from typing import Any

from fastapi import APIRouter, Query

from src.ai.decision_router import decision_router
from src.ai.providers.catalog import ModelCategory, list_catalog
from src.ai.providers.media import media_registry
from src.ai.providers.registry import provider_registry

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.get("/providers")
async def get_ai_providers() -> dict[str, Any]:
    return {"providers": provider_registry.list_providers()}


@router.get("/catalog")
async def get_ai_catalog(category: ModelCategory | None = Query(default=None)) -> dict[str, Any]:
    return {"models": list_catalog(category=category)}


@router.get("/decision-providers")
async def get_decision_providers() -> dict[str, Any]:
    return {"decision_providers": decision_router.list_providers()}


@router.get("/media-providers")
async def get_media_providers() -> dict[str, Any]:
    return {"media_providers": media_registry.list_adapters()}
