from collections import defaultdict
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.ai.providers.catalog import estimate_llm_cost_usd, get_model_spec
from src.domains.costs.models import GenerationCostEvent
from src.domains.costs.schemas import (
    AdminCostSummary,
    CostBreakdownItem,
    PricingTierRecommendation,
    ProfileCostBenchmark,
)
from src.domains.projects.models import GenerationRun, Project


def _estimate_run_cloud_cogs(
    profile: str,
    routing: dict[str, Any],
    settings_json: dict[str, Any],
) -> float:
    """Estimate full cloud API COGS for a run using catalog token & media pricing."""
    decision_model = str(routing.get("decision_model") or "gemini-decision-1")
    if decision_model == "heuristic-router-v1":
        decision_model = "gemini-decision-1"

    coder_model = str(
        routing.get("scene_coder_model")
        or (
            "openrouter/free"
            if profile == "free_dev"
            else "anthropic/claude-sonnet-4.5"
            if profile == "flagship"
            else "deepseek/deepseek-chat-v3.2"
        )
    )
    director_model = str(
        routing.get("director_model")
        or (
            "openrouter/free"
            if profile == "free_dev"
            else "google/gemini-2.5-pro"
            if profile == "flagship"
            else "openai/gpt-5"
        )
    )

    cogs = 0.0
    # Decision router (route + visual QA)
    cogs += estimate_llm_cost_usd(decision_model, 1000, 0)
    # Storyboard director (~600 in / 450 out tokens)
    cogs += estimate_llm_cost_usd(director_model, 600, 450)
    # Scene coder (~1800 in / 2200 out tokens)
    cogs += estimate_llm_cost_usd(coder_model, 1800, 2200)

    if routing.get("needs_bg_removal"):
        bg_spec = get_model_spec("fal-ai/birefnet")
        cogs += bg_spec.unit_cost_usd if bg_spec else 0.002

    if routing.get("needs_image_staging"):
        img_model = str(routing.get("image_gen_model") or "black-forest-labs/FLUX.1-schnell")
        img_spec = get_model_spec(img_model)
        cogs += img_spec.unit_cost_usd if img_spec else 0.003

    if routing.get("needs_video_broll"):
        vid_model = str(
            routing.get("video_gen_model") or "fal-ai/kling-video/v2/master/image-to-video"
        )
        vid_spec = get_model_spec(vid_model)
        cogs += vid_spec.unit_cost_usd if vid_spec else 0.28

    if settings_json.get("voiceover_enabled") and profile != "free_dev":
        tts_spec = get_model_spec("gpt-4o-mini-tts")
        cogs += tts_spec.unit_cost_usd if tts_spec else 0.015

    return round(cogs, 6)


def _default_cloud_cogs_for_profile(profile: str) -> float:
    if profile == "free_dev":
        return 0.0016
    if profile == "flagship":
        return _estimate_run_cloud_cogs(
            "flagship",
            {
                "scene_coder_model": "anthropic/claude-sonnet-4.5",
                "director_model": "google/gemini-2.5-pro",
                "needs_bg_removal": True,
                "needs_image_staging": True,
                "image_gen_model": "fal-ai/flux-pro/kontext",
                "needs_video_broll": True,
                "video_gen_model": "fal-ai/kling-video/v2/master/image-to-video",
            },
            {"voiceover_enabled": True},
        )
    return _estimate_run_cloud_cogs(
        "balanced",
        {
            "scene_coder_model": "deepseek/deepseek-chat-v3.2",
            "director_model": "openai/gpt-5",
            "needs_bg_removal": True,
            "needs_image_staging": True,
            "image_gen_model": "black-forest-labs/FLUX.1-schnell",
            "needs_video_broll": False,
        },
        {"voiceover_enabled": False},
    )


def _build_pricing_recommendations(
    profile_cogs: dict[str, float],
) -> list[PricingTierRecommendation]:
    free_cogs = round(
        profile_cogs.get("free_dev") or _default_cloud_cogs_for_profile("free_dev"), 6
    )
    balanced_cogs = round(
        profile_cogs.get("balanced") or _default_cloud_cogs_for_profile("balanced"), 6
    )
    flagship_cogs = round(
        profile_cogs.get("flagship") or _default_cloud_cogs_for_profile("flagship"), 6
    )

    balanced_margin = round(max(0.0, (1.0 - (balanced_cogs * 30.0) / 29.0) * 100.0), 2)
    flagship_margin = round(max(0.0, (1.0 - (flagship_cogs * 40.0) / 79.0) * 100.0), 2)

    return [
        PricingTierRecommendation(
            tier_name="Starter / Dev",
            target_profile="free_dev",
            monthly_price_usd=0.0,
            included_videos=5,
            estimated_cogs_per_video_usd=free_cogs,
            gross_margin_pct=0.0,
            notes=(
                "OpenRouter :free + FLUX Schnell / local templates + "
                "Kokoro-82M + $0 browser preview."
            ),
        ),
        PricingTierRecommendation(
            tier_name="Creator / Growth",
            target_profile="balanced",
            monthly_price_usd=29.0,
            included_videos=30,
            estimated_cogs_per_video_usd=balanced_cogs,
            gross_margin_pct=balanced_margin,
            notes="DeepSeek V3.2 + GPT-5 + BiRefNet + FLUX Schnell with on-demand MP4 export.",
        ),
        PricingTierRecommendation(
            tier_name="Studio / Pro",
            target_profile="flagship",
            monthly_price_usd=79.0,
            included_videos=40,
            estimated_cogs_per_video_usd=flagship_cogs,
            gross_margin_pct=flagship_margin,
            notes="Claude Sonnet 4.5 + Gemini 2.5 Pro + FLUX Kontext Pro + Kling hero B-roll.",
        ),
    ]


async def get_admin_cost_summary(db: AsyncSession) -> AdminCostSummary:
    totals = (
        await db.execute(
            select(
                func.count(GenerationCostEvent.id),
                func.coalesce(func.sum(GenerationCostEvent.cost_usd), 0.0),
            )
        )
    ).one()

    mode_rows = (
        await db.execute(
            select(
                Project.mode,
                func.count(GenerationCostEvent.id),
                func.coalesce(func.sum(GenerationCostEvent.cost_usd), 0.0),
            )
            .join(Project, Project.id == GenerationCostEvent.project_id)
            .group_by(Project.mode)
        )
    ).all()

    model_rows = (
        await db.execute(
            select(
                GenerationCostEvent.model,
                func.count(GenerationCostEvent.id),
                func.coalesce(func.sum(GenerationCostEvent.cost_usd), 0.0),
            ).group_by(GenerationCostEvent.model)
        )
    ).all()

    stage_rows = (
        await db.execute(
            select(
                GenerationCostEvent.stage,
                func.count(GenerationCostEvent.id),
                func.coalesce(func.sum(GenerationCostEvent.cost_usd), 0.0),
            ).group_by(GenerationCostEvent.stage)
        )
    ).all()

    completed_runs = (
        await db.execute(
            select(GenerationRun, Project.settings_json)
            .join(Project, Project.id == GenerationRun.project_id)
            .where(GenerationRun.status == "completed")
        )
    ).all()

    run_event_stats = (
        await db.execute(
            select(
                GenerationCostEvent.run_id,
                func.count(GenerationCostEvent.id),
                func.coalesce(func.sum(GenerationCostEvent.cost_usd), 0.0),
                func.coalesce(func.sum(GenerationCostEvent.latency_ms), 0),
            ).group_by(GenerationCostEvent.run_id)
        )
    ).all()
    events_by_run: dict[str, tuple[int, float, int]] = {
        str(rid): (int(cnt), float(cost), int(lat))
        for rid, cnt, cost, lat in run_event_stats
        if rid is not None
    }

    profile_buckets: dict[str, dict[str, Any]] = defaultdict(
        lambda: {
            "runs_count": 0,
            "events_count": 0,
            "actual_cost_usd": 0.0,
            "cloud_cogs_sum": 0.0,
            "latency_sum_ms": 0.0,
        }
    )

    total_run_latency = 0.0
    for run, settings_json in completed_runs:
        evt_count, actual_cost, evt_latency = events_by_run.get(run.id, (0, 0.0, 0))
        wall_ms = 0.0
        if run.completed_at and run.started_at:
            wall_ms = (run.completed_at - run.started_at).total_seconds() * 1000.0
        run_latency = wall_ms if wall_ms > 0 else float(evt_latency)
        cloud_cogs = _estimate_run_cloud_cogs(
            run.profile,
            dict(run.routing_decision_json or {}),
            dict(settings_json or {}),
        )

        bucket = profile_buckets[run.profile]
        bucket["runs_count"] += 1
        bucket["events_count"] += evt_count
        bucket["actual_cost_usd"] += actual_cost
        bucket["cloud_cogs_sum"] += cloud_cogs
        bucket["latency_sum_ms"] += run_latency
        total_run_latency += run_latency

    total_runs = len(completed_runs)
    avg_latency_ms = round(total_run_latency / total_runs, 2) if total_runs > 0 else 0.0

    by_profile: list[ProfileCostBenchmark] = []
    profile_cogs_map: dict[str, float] = {}
    for prof, bucket in sorted(profile_buckets.items()):
        rc = bucket["runs_count"]
        avg_cloud = round(bucket["cloud_cogs_sum"] / rc, 6) if rc else 0.0
        profile_cogs_map[prof] = avg_cloud
        by_profile.append(
            ProfileCostBenchmark(
                profile=prof,
                runs_count=rc,
                events_count=bucket["events_count"],
                actual_cost_usd=round(bucket["actual_cost_usd"], 6),
                avg_actual_per_run_usd=round(bucket["actual_cost_usd"] / rc, 6) if rc else 0.0,
                estimated_cloud_per_run_usd=avg_cloud,
                avg_run_latency_ms=round(bucket["latency_sum_ms"] / rc, 2) if rc else 0.0,
            )
        )

    return AdminCostSummary(
        total_events=int(totals[0] or 0),
        total_cost_usd=round(float(totals[1] or 0.0), 6),
        total_runs=total_runs,
        avg_latency_ms=avg_latency_ms,
        by_mode=[
            CostBreakdownItem(key=str(k), events_count=int(c), total_cost_usd=round(float(v), 6))
            for k, c, v in mode_rows
        ],
        by_model=[
            CostBreakdownItem(key=str(k), events_count=int(c), total_cost_usd=round(float(v), 6))
            for k, c, v in model_rows
        ],
        by_stage=[
            CostBreakdownItem(key=str(k), events_count=int(c), total_cost_usd=round(float(v), 6))
            for k, c, v in stage_rows
        ],
        by_profile=by_profile,
        pricing_recommendations=_build_pricing_recommendations(profile_cogs_map),
    )
