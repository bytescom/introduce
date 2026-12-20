from typing import Any
from urllib.parse import urlparse

import httpx

from src.ai.graph.nodes._common import emit_stage, render_engine_headers
from src.ai.graph.state import VideoProductionState
from src.ai.guardrails import sanitize_untrusted_web_text
from src.core.config import get_settings


async def ingest_node(state: VideoProductionState) -> dict[str, Any]:
    project_id = state["project_id"]
    mode = state.get("mode", "website")
    await emit_stage(project_id, "scanning", 10)

    brand_dna: dict[str, Any]
    if mode == "website" and state.get("source_url"):
        source_url = state["source_url"] or ""
        parsed = urlparse(source_url)
        domain = parsed.hostname or "example.com"
        brand_dna = {
            "domain": domain,
            "brand_name": domain.split(".")[0].capitalize(),
            "title": sanitize_untrusted_web_text(f"{domain} — Product Launch"),
            "description": sanitize_untrusted_web_text(
                state.get("prompt") or f"Official showcase for {domain}"
            ),
            "colors": ["#6c5ce7", "#090b10"],
            "headings": [f"Meet {domain.split('.')[0].capitalize()}"],
            "ctas": ["Get Started"],
            "screenshots": {},
        }
        try:
            async with httpx.AsyncClient(timeout=45.0, trust_env=False) as client:
                resp = await client.post(
                    f"{get_settings().render_engine_url}/internal/capture",
                    headers=render_engine_headers(),
                    json={"url": source_url, "projectId": project_id},
                )
                if resp.status_code == 200:
                    cap = resp.json()
                    brand_dna = {
                        "domain": cap.get("domain", domain),
                        "brand_name": (
                            sanitize_untrusted_web_text(cap.get("title") or domain)
                            .split("—")[0]
                            .split("|")[0]
                            .strip()[:48]
                            or domain
                        ),
                        "title": sanitize_untrusted_web_text(cap.get("title") or domain),
                        "description": sanitize_untrusted_web_text(cap.get("description") or ""),
                        "colors": cap.get("colors") or ["#6c5ce7", "#090b10"],
                        "headings": [
                            sanitize_untrusted_web_text(h) for h in (cap.get("headings") or [])
                        ],
                        "ctas": [sanitize_untrusted_web_text(c) for c in (cap.get("ctas") or [])],
                        "screenshots": cap.get("screenshots") or {},
                    }
        except Exception:  # noqa: BLE001
            # Graceful fallback when render-engine is offline or target site blocks capture
            pass
    else:
        prompt_text = sanitize_untrusted_web_text(state.get("prompt") or "Studio Product Launch")
        brand_dna = {
            "domain": "framepulse.app",
            "brand_name": prompt_text.split()[0].capitalize() if prompt_text else "Product",
            "title": prompt_text[:80],
            "description": prompt_text,
            "colors": ["#6c5ce7", "#090b10"],
            "headings": [prompt_text[:60] or "Studio Product Launch"],
            "ctas": ["Shop Now"],
            "asset_keys": state.get("asset_keys") or [],
        }

    await emit_stage(project_id, "brand_extracted", 25, extra={"brand_dna": brand_dna})
    return {
        "brand_dna": brand_dna,
        "stage_history": ["scanning", "brand_extracted"],
    }
