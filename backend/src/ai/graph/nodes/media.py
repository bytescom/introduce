from typing import Any

from src.ai.graph.nodes._common import emit_stage
from src.ai.graph.state import CostEventRecord, VideoProductionState
from src.ai.providers.media import media_registry


async def media_node(state: VideoProductionState) -> dict[str, Any]:
    project_id = state["project_id"]
    routing = state.get("routing_decision") or {}
    settings = state.get("settings") or {}
    brand_dna = state.get("brand_dna") or {}
    asset_keys = state.get("asset_keys") or []

    artifacts: list[dict[str, Any]] = []
    costs: list[CostEventRecord] = []

    if routing.get("needs_bg_removal") and asset_keys:
        res = await media_registry.run(
            "bg_removal",
            {"source_key": asset_keys[0]},
        )
        artifacts.append(res.model_dump())
        costs.append(
            {
                "stage": "media_bg_removal",
                "provider": res.provider,
                "model": res.model,
                "input_units": 1,
                "output_units": 1,
                "cost_usd": res.cost_usd,
                "latency_ms": res.latency_ms,
                "confidence_score": None,
            }
        )

    if routing.get("needs_image_staging"):
        res = await media_registry.run(
            "image_gen",
            {"prompt": brand_dna.get("description") or state.get("prompt") or "Studio backdrop"},
            model=routing.get("image_gen_model"),
        )
        artifacts.append(res.model_dump())
        costs.append(
            {
                "stage": "media_image_gen",
                "provider": res.provider,
                "model": res.model,
                "input_units": 1,
                "output_units": 1,
                "cost_usd": res.cost_usd,
                "latency_ms": res.latency_ms,
                "confidence_score": None,
            }
        )

    if routing.get("needs_video_broll"):
        res = await media_registry.run(
            "video_gen",
            {"prompt": brand_dna.get("description") or state.get("prompt") or "Product B-roll"},
            model=routing.get("video_gen_model"),
        )
        artifacts.append(res.model_dump())
        costs.append(
            {
                "stage": "media_video_gen",
                "provider": res.provider,
                "model": res.model,
                "input_units": 1,
                "output_units": 1,
                "cost_usd": res.cost_usd,
                "latency_ms": res.latency_ms,
                "confidence_score": None,
            }
        )

    if settings.get("voiceover_enabled"):
        res = await media_registry.run(
            "tts",
            {"text": brand_dna.get("description") or "Discover what is next."},
        )
        artifacts.append(res.model_dump())
        costs.append(
            {
                "stage": "media_tts",
                "provider": res.provider,
                "model": res.model,
                "input_units": 1,
                "output_units": 1,
                "cost_usd": res.cost_usd,
                "latency_ms": res.latency_ms,
                "confidence_score": None,
            }
        )

    await emit_stage(project_id, "media_enriched", 50, extra={"artifact_count": len(artifacts)})
    return {
        "media_artifacts": artifacts,
        "cost_events": costs,
        "stage_history": ["media_enriched"],
    }
