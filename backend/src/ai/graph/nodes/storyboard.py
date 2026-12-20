import time
from typing import Any

from pydantic import BaseModel, Field

from src.ai.graph.nodes._common import emit_stage
from src.ai.graph.state import CostEventRecord, VideoProductionState
from src.ai.providers.catalog import estimate_llm_cost_usd
from src.ai.providers.registry import provider_registry


class StoryboardBeat(BaseModel):
    beat: str
    headline: str
    copy_line: str
    duration_seconds: float = 5.0


class StoryboardPlan(BaseModel):
    template_id: str
    brand_name: str
    headline: str
    subhead: str
    feature_title: str
    feature_body: str
    cta_text: str
    accent_color: str = "#6c5ce7"
    bg_color: str = "#090b10"
    beats: list[StoryboardBeat] = Field(default_factory=list)


def _normalize_hex(raw: str | None, fallback: str) -> str:
    if raw and raw.startswith("#") and len(raw) == 7:
        return raw
    return fallback


def _fallback_storyboard(state: VideoProductionState) -> StoryboardPlan:
    brand_dna = state.get("brand_dna") or {}
    mode = state.get("mode", "website")
    settings = state.get("settings") or {}
    duration = float(settings.get("duration_seconds") or 30)
    follow_up = state.get("follow_up_instruction") or ""

    brand_name = str(brand_dna.get("brand_name") or "FramePulse")[:40]
    headings = brand_dna.get("headings") or []
    ctas = brand_dna.get("ctas") or []
    headline = str(follow_up or (headings[0] if headings else brand_dna.get("title") or brand_name))
    subhead = str(
        brand_dna.get("description")
        or state.get("prompt")
        or "Deterministic launch storytelling crafted in seconds."
    )[:140]
    cta_text = str(ctas[0] if ctas else ("Shop Now" if mode == "product" else "Get Started"))[:32]
    colors = brand_dna.get("colors") or []
    accent = _normalize_hex(colors[0] if colors else None, "#6c5ce7")
    template_id = state.get("template_id") or (
        "product/product-turntable" if mode == "product" else "website/browser-device-stage"
    )

    per_beat = round(duration / 5.0, 2)
    domain = str(brand_dna.get("domain") or "framepulse.app")
    beats = [
        StoryboardBeat(
            beat="Hook",
            headline=headline[:60],
            copy_line=subhead[:80],
            duration_seconds=per_beat,
        ),
        StoryboardBeat(
            beat="Tension",
            headline="Built for speed",
            copy_line="Eliminate manual production bottlenecks.",
            duration_seconds=per_beat,
        ),
        StoryboardBeat(
            beat="Reveal",
            headline=brand_name,
            copy_line=subhead[:80],
            duration_seconds=per_beat,
        ),
        StoryboardBeat(
            beat="Proof",
            headline="Studio Motion",
            copy_line="Frame-accurate 60fps composition.",
            duration_seconds=per_beat,
        ),
        StoryboardBeat(
            beat="CTA",
            headline=cta_text,
            copy_line=domain,
            duration_seconds=per_beat,
        ),
    ]
    return StoryboardPlan(
        template_id=template_id,
        brand_name=brand_name,
        headline=headline[:90],
        subhead=subhead,
        feature_title="Studio Motion",
        feature_body="Frame-locked transitions crafted for conversion.",
        cta_text=cta_text,
        accent_color=accent,
        bg_color="#090b10",
        beats=beats,
    )


async def storyboard_node(state: VideoProductionState) -> dict[str, Any]:
    project_id = state["project_id"]
    routing = state.get("routing_decision") or {}
    director_model = str(routing.get("director_model") or "openrouter/free")
    provider_name = str(routing.get("scene_coder_provider") or "openrouter")

    started = time.perf_counter()
    plan: StoryboardPlan | None = None
    used_provider = "local_director"
    in_tokens = 350
    out_tokens = 250

    if provider_registry.is_configured(provider_name):
        try:
            llm = provider_registry.get_chat_model(
                director_model,
                provider=provider_name,
                temperature=0.3,
            )
            structured = llm.with_structured_output(StoryboardPlan)
            prompt = (
                f"Create a 5-beat marketing video StoryboardPlan for mode={state.get('mode')}.\n"
                f"Brand DNA: {state.get('brand_dna')}\n"
                f"User prompt: {state.get('prompt')}\n"
                f"Follow-up edit: {state.get('follow_up_instruction') or 'none'}"
            )
            result = await structured.ainvoke(prompt)
            plan = StoryboardPlan(**result) if isinstance(result, dict) else result
            used_provider = provider_name
        except Exception:  # noqa: BLE001
            plan = None

    if plan is None:
        plan = _fallback_storyboard(state)
        in_tokens = 0
        out_tokens = 0

    latency_ms = int((time.perf_counter() - started) * 1000)
    cost_usd = (
        estimate_llm_cost_usd(director_model, in_tokens, out_tokens)
        if used_provider != "local_director"
        else 0.0
    )

    variables = {
        "brandName": plan.brand_name,
        "headline": plan.headline,
        "subhead": plan.subhead,
        "featureTitle": plan.feature_title,
        "featureBody": plan.feature_body,
        "ctaText": plan.cta_text,
        "domain": str((state.get("brand_dna") or {}).get("domain") or "framepulse.app"),
        "accentColor": plan.accent_color,
        "bgColor": plan.bg_color,
        "duration": int((state.get("settings") or {}).get("duration_seconds") or 30),
    }

    director_used = (
        director_model if used_provider != "local_director" else "deterministic-director-v1"
    )
    cost_event: CostEventRecord = {
        "stage": "storyboard",
        "provider": used_provider,
        "model": director_used,
        "input_units": in_tokens,
        "output_units": out_tokens,
        "cost_usd": cost_usd,
        "latency_ms": latency_ms,
        "confidence_score": None,
    }

    await emit_stage(project_id, "storyboard_ready", 65, extra={"beats": len(plan.beats)})
    return {
        "storyboard": plan.model_dump(),
        "template_id": plan.template_id,
        "variables": variables,
        "cost_events": [cost_event],
        "stage_history": ["storyboard_ready"],
    }
