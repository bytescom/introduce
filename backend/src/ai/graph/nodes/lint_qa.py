from typing import Any

import httpx

from src.ai.decision_router import decision_router
from src.ai.graph.nodes._common import emit_stage, render_engine_headers
from src.ai.graph.state import CostEventRecord, VideoProductionState
from src.ai.providers.catalog import get_next_escalation_model
from src.core.config import get_settings


def _local_contract_lint(html_content: str) -> dict[str, Any]:
    findings: list[dict[str, str]] = []
    if 'data-composition-id="root"' not in html_content:
        findings.append(
            {"severity": "error", "code": "missing-root", "message": "Missing root composition"}
        )
    if "window.__timelines" not in html_content:
        findings.append(
            {
                "severity": "error",
                "code": "missing-timelines",
                "message": "Missing window.__timelines registration",
            }
        )
    errors = len(findings)
    return {
        "ok": errors == 0,
        "shouldBlockRender": errors > 0,
        "errorCount": errors,
        "warningCount": 0,
        "findings": findings,
    }


async def run_hyperframes_lint(bundle_dir: str, html_content: str) -> dict[str, Any]:
    """Validate bundle via render-engine /internal/lint with offline fallback."""
    try:
        async with httpx.AsyncClient(timeout=15.0, trust_env=False) as client:
            resp = await client.post(
                f"{get_settings().render_engine_url}/internal/lint",
                headers=render_engine_headers(),
                json={"bundleDir": bundle_dir},
            )
            if resp.status_code == 200:
                return resp.json()
    except Exception:  # noqa: BLE001
        pass
    return _local_contract_lint(html_content)


async def lint_qa_node(state: VideoProductionState) -> dict[str, Any]:
    project_id = state["project_id"]
    bundle_dir = state.get("bundle_dir") or ""
    html_content = state.get("html_content") or ""
    repair_attempts = int(state.get("repair_attempts") or 0)
    max_repairs = int(state.get("max_repairs") or 2)
    active_coder = state.get("active_coder_model") or "openrouter/free"

    lint_report = await run_hyperframes_lint(bundle_dir, html_content)
    qa_decision = await decision_router.evaluate_visual_qa(
        {
            "project_id": project_id,
            "lint_report": lint_report,
            "html_content": html_content,
        }
    )

    qa_cost: CostEventRecord = {
        "stage": "visual_qa",
        "provider": qa_decision.decision_provider,
        "model": qa_decision.decision_model,
        "input_units": 400,
        "output_units": 0,
        "cost_usd": qa_decision.cost_usd,
        "latency_ms": qa_decision.latency_ms,
        "confidence_score": qa_decision.confidence,
    }

    lint_ok = bool(lint_report.get("ok")) and not bool(lint_report.get("shouldBlockRender"))
    passed = lint_ok and qa_decision.passed

    if not passed and repair_attempts < max_repairs:
        next_attempts = repair_attempts + 1
        next_coder = (
            get_next_escalation_model(active_coder) if next_attempts >= 2 else active_coder
        )
        return {
            "lint_report": lint_report,
            "qa_decision": qa_decision.model_dump(),
            "repair_attempts": next_attempts,
            "active_coder_model": next_coder,
            "status": "repairing",
            "cost_events": [qa_cost],
            "stage_history": ["lint_qa_retry"],
        }

    await emit_stage(project_id, "audio_ready", 92)
    final_status = "preview_ready" if passed else "completed_with_warnings"
    await emit_stage(
        project_id,
        "preview_ready",
        100,
        status=final_status,
        extra={"qa_score": qa_decision.visual_quality, "lint_ok": lint_ok},
    )

    return {
        "lint_report": lint_report,
        "qa_decision": qa_decision.model_dump(),
        "status": final_status,
        "cost_events": [qa_cost],
        "stage_history": ["audio_ready", "preview_ready"],
    }
