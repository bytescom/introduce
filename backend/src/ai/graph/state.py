import operator
from typing import Annotated, Any, Literal, TypedDict


class CostEventRecord(TypedDict):
    stage: str
    provider: str
    model: str
    input_units: int
    output_units: int
    cost_usd: float
    latency_ms: int
    confidence_score: float | None


class VideoProductionState(TypedDict, total=False):
    project_id: str
    run_id: str
    mode: Literal["website", "product"]
    profile: str
    source_url: str | None
    prompt: str | None
    follow_up_instruction: str | None
    asset_keys: list[str]
    settings: dict[str, Any]
    version_no: int

    brand_dna: dict[str, Any]
    routing_decision: dict[str, Any]
    media_artifacts: list[dict[str, Any]]
    storyboard: dict[str, Any]
    template_id: str
    bundle_dir: str
    html_bundle_key: str
    html_content: str
    variables: dict[str, Any]

    lint_report: dict[str, Any]
    qa_decision: dict[str, Any]
    repair_attempts: int
    max_repairs: int
    active_coder_model: str
    status: str
    error: str | None

    cost_events: Annotated[list[CostEventRecord], operator.add]
    stage_history: Annotated[list[str], operator.add]
    messages: Annotated[list[dict[str, str]], operator.add]
