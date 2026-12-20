from pydantic import BaseModel, Field


class CostBreakdownItem(BaseModel):
    key: str
    events_count: int
    total_cost_usd: float


class ProfileCostBenchmark(BaseModel):
    profile: str
    runs_count: int
    events_count: int
    actual_cost_usd: float
    avg_actual_per_run_usd: float
    estimated_cloud_per_run_usd: float
    avg_run_latency_ms: float


class PricingTierRecommendation(BaseModel):
    tier_name: str
    target_profile: str
    monthly_price_usd: float
    included_videos: int
    estimated_cogs_per_video_usd: float
    gross_margin_pct: float
    notes: str


class AdminCostSummary(BaseModel):
    total_events: int
    total_cost_usd: float
    total_runs: int = 0
    avg_latency_ms: float = 0.0
    by_mode: list[CostBreakdownItem]
    by_model: list[CostBreakdownItem]
    by_stage: list[CostBreakdownItem]
    by_profile: list[ProfileCostBenchmark] = Field(default_factory=list)
    pricing_recommendations: list[PricingTierRecommendation] = Field(default_factory=list)
