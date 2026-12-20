import asyncio
import json
from collections.abc import AsyncGenerator

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.database import get_db
from src.core.events import event_bus
from src.core.storage import get_storage
from src.domains.projects.models import RenderJob
from src.domains.projects.schemas import (
    GenerationRunOut,
    ProjectCreateRequest,
    ProjectMessageRequest,
    ProjectMessageResponse,
    ProjectOut,
    ProjectVersionOut,
    RenderJobOut,
    UrlPreviewRequest,
    UrlPreviewResponse,
    VariablesPatchRequest,
)
from src.domains.projects.services import (
    create_project,
    enqueue_render_job,
    get_project,
    list_projects,
    patch_project_variables,
    preview_url,
    resolve_bundle_asset_path,
    start_project_generation,
)

router = APIRouter(tags=["projects"])


@router.post("/api/url/preview", response_model=UrlPreviewResponse)
async def url_preview(payload: UrlPreviewRequest) -> UrlPreviewResponse:
    return preview_url(payload.url)


@router.post("/api/projects", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
async def create_project_endpoint(
    payload: ProjectCreateRequest,
    db: AsyncSession = Depends(get_db),
) -> ProjectOut:
    return await create_project(db, payload)


@router.get("/api/projects", response_model=list[ProjectOut])
async def list_projects_endpoint(db: AsyncSession = Depends(get_db)) -> list[ProjectOut]:
    return await list_projects(db)


@router.get("/api/projects/{project_id}", response_model=ProjectOut)
async def get_project_endpoint(
    project_id: str,
    db: AsyncSession = Depends(get_db),
) -> ProjectOut:
    return await get_project(db, project_id)


@router.get("/api/projects/{project_id}/events")
async def project_events_sse(
    project_id: str,
    db: AsyncSession = Depends(get_db),
) -> StreamingResponse:
    project = await get_project(db, project_id)

    async def event_stream() -> AsyncGenerator[str, None]:
        initial = {
            "project_id": project.id,
            "stage": project.latest_run.current_stage if project.latest_run else project.status,
            "progress_pct": project.latest_run.progress_pct if project.latest_run else 0,
            "status": project.status,
        }
        yield f"event: stage\ndata: {json.dumps(initial)}\n\n"

        try:
            async with event_bus.subscription(project_id) as queue:
                while True:
                    try:
                        event = await asyncio.wait_for(queue.get(), timeout=15.0)
                        yield f"event: stage\ndata: {json.dumps(event)}\n\n"
                    except TimeoutError:
                        yield ": keep-alive\n\n"
        except asyncio.CancelledError:
            return

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.patch("/api/projects/{project_id}/variables", response_model=ProjectVersionOut)
async def patch_variables_endpoint(
    project_id: str,
    payload: VariablesPatchRequest,
    db: AsyncSession = Depends(get_db),
) -> ProjectVersionOut:
    return await patch_project_variables(db, project_id, payload.variables)


@router.post("/api/projects/{project_id}/generate", response_model=GenerationRunOut)
async def generate_project_endpoint(
    project_id: str,
    sync: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
) -> GenerationRunOut:
    return await start_project_generation(db, project_id, sync=sync)


@router.post("/api/projects/{project_id}/messages", response_model=ProjectMessageResponse)
async def post_message_endpoint(
    project_id: str,
    payload: ProjectMessageRequest,
    sync: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
) -> ProjectMessageResponse:
    await get_project(db, project_id)
    run = await start_project_generation(
        db,
        project_id,
        sync=sync,
        follow_up_instruction=payload.message,
    )
    return ProjectMessageResponse(
        project_id=project_id,
        accepted=True,
        message=payload.message,
        status=run.status,
    )


@router.get("/api/projects/{project_id}/bundle/{asset_path:path}")
async def serve_bundle_asset_endpoint(
    project_id: str,
    asset_path: str,
    db: AsyncSession = Depends(get_db),
) -> FileResponse:
    file_path = await resolve_bundle_asset_path(db, project_id, asset_path)
    return FileResponse(path=file_path, headers={"Cache-Control": "no-store"})


@router.post("/api/projects/{project_id}/render", response_model=RenderJobOut)
async def trigger_render_endpoint(
    project_id: str,
    sync: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
) -> RenderJobOut:
    return await enqueue_render_job(db, project_id, sync=sync)


@router.get("/api/projects/{project_id}/download")
async def download_render_endpoint(
    project_id: str,
    db: AsyncSession = Depends(get_db),
) -> FileResponse:
    job = await db.scalar(
        select(RenderJob)
        .where(RenderJob.project_id == project_id, RenderJob.status == "completed")
        .order_by(desc(RenderJob.created_at))
        .limit(1)
    )
    if job is None or not job.output_key:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No completed MP4 render exists yet for this project.",
        )
    file_path = get_storage().get_path(job.output_key)
    if not file_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rendered file missing")
    return FileResponse(path=file_path, media_type="video/mp4", filename=f"{project_id}.mp4")
