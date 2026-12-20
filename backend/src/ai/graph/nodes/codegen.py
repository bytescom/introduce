import html
import logging
import time
from pathlib import Path
from typing import Any

import httpx

from src.ai.graph.nodes._common import emit_stage, render_engine_headers
from src.ai.graph.state import CostEventRecord, VideoProductionState
from src.ai.providers.catalog import estimate_llm_cost_usd
from src.ai.providers.registry import provider_registry
from src.core.config import get_settings

logger = logging.getLogger(__name__)


def _synthesize_fallback_html(variables: dict[str, Any]) -> str:
    brand = html.escape(str(variables.get("brandName") or "FramePulse"))
    headline = html.escape(str(variables.get("headline") or "Launch Faster"))
    subhead = html.escape(str(variables.get("subhead") or ""))
    cta = html.escape(str(variables.get("ctaText") or "Get Started"))
    accent = html.escape(str(variables.get("accentColor") or "#6c5ce7"))
    bg = html.escape(str(variables.get("bgColor") or "#090b10"))
    duration = int(variables.get("duration") or 30)
    return (
        "<!DOCTYPE html>\n<html lang=\"en\">\n<head><meta charset=\"UTF-8\" />"
        f"<title>{brand}</title>"
        f"<style>html,body{{width:1920px;height:1080px;margin:0;background:{bg};color:#fff;"
        "font-family:system-ui,sans-serif;overflow:hidden;}</style></head>\n<body>\n"
        f'<div id="root" data-composition-id="root" data-width="1920" data-height="1080" '
        f'data-start="0" data-duration="{duration}" style="padding:120px;">\n'
        f'  <div id="hf-brand" data-hf-id="hf-brand" data-slot="brandName" '
        f'style="color:{accent};font-size:28px;">{brand}</div>\n'
        f'  <h1 id="hf-headline" data-hf-id="hf-headline" data-slot="headline" '
        f'style="font-size:76px;">{headline}</h1>\n'
        f'  <p id="hf-subhead" data-hf-id="hf-subhead" data-slot="subhead" '
        f'style="font-size:30px;">{subhead}</p>\n'
        f'  <span id="hf-cta" data-hf-id="hf-cta" data-slot="ctaText" '
        f'style="background:{accent};padding:18px 36px;">{cta}</span>\n'
        "</div>\n<script src=\"./gsap.min.js\"></script>\n<script>\n"
        "window.__timelines = window.__timelines || {};\n"
        "const tl = gsap.timeline({ paused: true });\n"
        'tl.from("#hf-headline", { opacity: 0, y: 30, duration: 0.6 }, 0);\n'
        'window.__timelines["root"] = tl;\n'
        "</script>\n</body>\n</html>\n"
    )


async def codegen_node(state: VideoProductionState) -> dict[str, Any]:
    project_id = state["project_id"]
    version_no = int(state.get("version_no") or 1)
    repair_attempts = int(state.get("repair_attempts") or 0)
    template_id = state.get("template_id") or "website/browser-device-stage"
    variables = dict(state.get("variables") or {})
    coder_model = state.get("active_coder_model") or "openrouter/free"
    routing = state.get("routing_decision") or {}
    provider_name = str(routing.get("scene_coder_provider") or "openrouter")

    bundle_key = f"bundles/{project_id}/v{version_no}"
    bundle_dir = (get_settings().resolved_storage_dir / bundle_key).resolve()
    bundle_dir.mkdir(parents=True, exist_ok=True)
    entry_path = bundle_dir / "index.html"

    started = time.perf_counter()
    used_provider = "template_engine"
    in_tokens = 0
    out_tokens = 0
    html_content = ""

    # On repair iterations, if an LLM provider is configured, ask it to patch the HTML;
    # otherwise fall back cleanly to deterministic template materialization / repair.
    if repair_attempts > 0 and provider_registry.is_configured(provider_name):
        try:
            llm = provider_registry.get_chat_model(
                coder_model, provider=provider_name, temperature=0.1
            )
            lint_findings = (state.get("lint_report") or {}).get("findings") or []
            repair_prompt = (
                "Fix the HyperFrames HTML composition lint errors below. "
                "Return ONLY valid HTML containing data-composition-id='root' "
                "and window.__timelines['root'] = tl.\n"
                f"Findings: {lint_findings}\n"
                f"Current HTML:\n{state.get('html_content', '')[:8000]}"
            )
            msg = await llm.ainvoke(repair_prompt)
            candidate = str(getattr(msg, "content", "")).strip()
            if "<html" in candidate.lower() and "data-composition-id" in candidate:
                html_content = candidate
                entry_path.write_text(html_content, encoding="utf-8")
                used_provider = provider_name
                in_tokens = 900
                out_tokens = 900
        except Exception:  # noqa: BLE001
            html_content = ""

    if not html_content:
        try:
            async with httpx.AsyncClient(timeout=20.0, trust_env=False) as client:
                resp = await client.post(
                    f"{get_settings().render_engine_url}/internal/templates/materialize",
                    headers=render_engine_headers(),
                    json={
                        "templateId": template_id,
                        "bundleDir": str(bundle_dir),
                        "variables": variables,
                    },
                )
                if resp.status_code == 200 and entry_path.exists():
                    html_content = entry_path.read_text(encoding="utf-8")
                    used_provider = "render_engine_templates"
                else:
                    logger.warning(
                        "render-engine materialize returned %s: %s", resp.status_code, resp.text
                    )
        except Exception as exc:  # noqa: BLE001
            logger.warning("render-engine materialize unavailable: %s", exc)
            html_content = ""

    if not html_content:
        html_content = _synthesize_fallback_html(variables)
        entry_path.write_text(html_content, encoding="utf-8")
        # Copy local gsap.min.js if available in render-engine/node_modules
        gsap_src = (
            Path(__file__).resolve().parents[5]
            / "render-engine"
            / "node_modules"
            / "gsap"
            / "dist"
            / "gsap.min.js"
        )
        if gsap_src.exists():
            (bundle_dir / "gsap.min.js").write_bytes(gsap_src.read_bytes())

    latency_ms = int((time.perf_counter() - started) * 1000)
    cost_usd = (
        estimate_llm_cost_usd(coder_model, in_tokens, out_tokens)
        if used_provider not in {"template_engine", "render_engine_templates"}
        else 0.0
    )

    is_template_fallback = used_provider in {"template_engine", "render_engine_templates"}
    cost_event: CostEventRecord = {
        "stage": f"codegen_attempt_{repair_attempts + 1}",
        "provider": used_provider,
        "model": template_id if is_template_fallback else coder_model,
        "input_units": in_tokens,
        "output_units": out_tokens,
        "cost_usd": cost_usd,
        "latency_ms": latency_ms,
        "confidence_score": None,
    }

    await emit_stage(
        project_id,
        "scene_compiled",
        80,
        extra={"template_id": template_id, "attempt": repair_attempts + 1},
    )
    return {
        "bundle_dir": str(bundle_dir),
        "html_bundle_key": bundle_key,
        "html_content": html_content,
        "cost_events": [cost_event],
        "stage_history": ["scene_compiled"],
    }
