from typing import Any

from src.ai.decision_router import decision_router
from src.ai.graph.nodes._common import emit_stage
from src.ai.graph.state import CostEventRecord, VideoProductionState


async def vision_node(state: VideoProductionState) -> dict[str, Any]:
    project_id = state["project_id"]
    decision = await decision_router.route_project(
        {
            "mode": state.get("mode", "website"),
            "profile": state.get("profile", "free_dev"),
            "source_url": state.get("source_url"),
            "prompt": state.get("prompt"),
            "asset_keys": state.get("asset_keys") or [],
            "brand_dna": state.get("brand_dna") or {},
        }
    )

    decision_dict = decision.model_dump()
    cost_event: CostEventRecord = {
        "stage": "decision_router",
        "provider": decision.decision_provider,
        "model": decision.decision_model,
        "input_units": 600,
        "output_units": 0,
        "cost_usd": decision.cost_usd,
        "latency_ms": decision.latency_ms,
        "confidence_score": decision.scene_coder_confidence,
    }

    await emit_stage(
        project_id,
        "vision_analyzed",
        35,
        extra={
            "complexity_tier": decision.complexity_tier,
            "scene_coder_model": decision.scene_coder_model,
            "escalated": decision.escalated,
        },
    )
    return {
        "routing_decision": decision_dict,
        "active_coder_model": decision.scene_coder_model,
        "template_id": decision.template_pack,
        "cost_events": [cost_event],
        "stage_history": ["vision_analyzed"],
    }
