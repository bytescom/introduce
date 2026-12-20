from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field


class UrlPreviewRequest(BaseModel):
    url: str = Field(min_length=4, max_length=2048)


class UrlPreviewResponse(BaseModel):
    normalized_url: str
    domain: str
    favicon_url: str


class ProjectSettings(BaseModel):
    duration_seconds: int = Field(default=30, ge=10, le=90)
    aspect_ratio: Literal["16:9", "9:16", "1:1"] = "16:9"
    language: str = "en"
    music_enabled: bool = True
    voiceover_enabled: bool = False
    model_profile: str = "auto"


class ProjectCreateRequest(BaseModel):
    mode: Literal["website", "product"]
    title: str | None = Field(default=None, max_length=200)
    source_url: str | None = Field(default=None, max_length=2048)
    prompt: str | None = Field(default=None, max_length=4000)
    asset_keys: list[str] = Field(default_factory=list)
    settings: ProjectSettings = Field(default_factory=ProjectSettings)
    auto_start: bool = False


class GenerationRunOut(BaseModel):
    id: str
    profile: str
    current_stage: str
    progress_pct: int
    status: str
    routing_decision_json: dict[str, Any]
    error_message: str | None = None
    started_at: datetime
    completed_at: datetime | None = None

    model_config = {"from_attributes": True}


class ProjectVersionOut(BaseModel):
    id: str
    version_no: int
    html_bundle_key: str | None = None
    variables_json: dict[str, Any]
    lint_status: str
    qa_score: float | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class RenderJobOut(BaseModel):
    id: str
    project_id: str
    version_id: str | None = None
    status: str
    progress_pct: int
    output_key: str | None = None
    error_message: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ProjectOut(BaseModel):
    id: str
    mode: str
    title: str
    source_url: str | None = None
    prompt: str | None = None
    settings_json: dict[str, Any]
    status: str
    created_at: datetime
    updated_at: datetime
    latest_run: GenerationRunOut | None = None
    latest_version: ProjectVersionOut | None = None
    latest_render: RenderJobOut | None = None

    model_config = {"from_attributes": True}


class VariablesPatchRequest(BaseModel):
    variables: dict[str, Any]


class ProjectMessageRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)


class ProjectMessageResponse(BaseModel):
    project_id: str
    accepted: bool
    message: str
    status: str
