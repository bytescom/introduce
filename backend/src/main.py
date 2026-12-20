from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.ai.router import router as ai_router
from src.core.config import get_settings
from src.core.database import check_db_connection
from src.domains.auth.router import router as auth_router
from src.domains.costs.router import router as costs_router
from src.domains.projects.router import router as projects_router
from src.domains.uploads.router import router as uploads_router


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()
    settings.resolved_storage_dir.mkdir(parents=True, exist_ok=True)
    app.state.http_client = httpx.AsyncClient(timeout=httpx.Timeout(30.0))
    await check_db_connection()
    try:
        yield
    finally:
        await app.state.http_client.aclose()


settings = get_settings()

app = FastAPI(
    title=f"{settings.app_name} API",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/healthz")
async def healthz() -> dict[str, str]:
    db_ok = await check_db_connection()
    return {
        "status": "ok",
        "service": "backend",
        "db": "ok" if db_ok else "error",
        "storage_backend": settings.storage_backend,
        "event_bus": settings.event_bus_backend,
    }


app.include_router(auth_router)
app.include_router(uploads_router)
app.include_router(projects_router)
app.include_router(costs_router)
app.include_router(ai_router)
