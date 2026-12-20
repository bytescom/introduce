import asyncio
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import httpx
from fastapi import HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from src.ai.graph.workflow import run_project_pipeline
from src.core.config import get_settings
from src.core.events import event_bus
from src.core.security import validate_public_url
from src.domains.projects.models import (
    GenerationRun,
    Project,
    ProjectAsset,
    ProjectVersion,
    RenderJob,
)
from src.domains.projects.schemas import (
    GenerationRunOut,
    ProjectCreateRequest,
    ProjectOut,
    ProjectVersionOut,
    RenderJobOut,
    UrlPreviewResponse,
)

_BACKGROUND_TASKS: set[asyncio.Task[Any]] = set()


def preview_url(raw_url: str) -> UrlPreviewResponse:
    candidate = raw_url.strip()
    if "://" not in candidate:
        candidate = f"https://{candidate}"
    try:
        normalized = validate_public_url(candidate, resolve_dns=False)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    parsed = urlparse(normalized)
    domain = parsed.hostname or ""
    return UrlPreviewResponse(
        normalized_url=normalized,
        domain=domain,
        favicon_url=f"https://www.google.com/s2/favicons?domain={domain}&sz=64",
    )


async def _serialize_project(db: AsyncSession, project: Project) -> ProjectOut:
    latest_run = await db.scalar(
        select(GenerationRun)
        .where(GenerationRun.project_id == project.id)
        .order_by(desc(GenerationRun.started_at))
        .limit(1)
    )
    latest_version = await db.scalar(
        select(ProjectVersion)
        .where(ProjectVersion.project_id == project.id)
        .order_by(desc(ProjectVersion.version_no))
        .limit(1)
    )
    latest_render = await db.scalar(
        select(RenderJob)
        .where(RenderJob.project_id == project.id)
        .order_by(desc(RenderJob.created_at))
        .limit(1)
    )
    return ProjectOut(
        id=project.id,
        mode=project.mode,
        title=project.title,
        source_url=project.source_url,
        prompt=project.prompt,
        settings_json=project.settings_json,
        status=project.status,
        created_at=project.created_at,
        updated_at=project.updated_at,
        latest_run=GenerationRunOut.model_validate(latest_run) if latest_run else None,
        latest_version=ProjectVersionOut.model_validate(latest_version) if latest_version else None,
        latest_render=RenderJobOut.model_validate(latest_render) if latest_render else None,
    )


async def create_project(db: AsyncSession, payload: ProjectCreateRequest) -> ProjectOut:
    normalized_url: str | None = None
    if payload.mode == "website":
        if not payload.source_url:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="source_url is required when mode is 'website'.",
            )
        normalized_url = preview_url(payload.source_url).normalized_url
    elif not payload.prompt and not payload.asset_keys:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide a product prompt or at least one uploaded asset.",
        )

    default_title = (
        urlparse(normalized_url).hostname if normalized_url else (payload.prompt or "Product Video")
    )
    title = (payload.title or default_title or "Untitled Project")[:200]

    project = Project(
        mode=payload.mode,
        title=title,
        source_url=normalized_url,
        prompt=payload.prompt,
        settings_json=payload.settings.model_dump(),
        status="queued",
    )
    db.add(project)
    await db.flush()

    for key in payload.asset_keys:
        db.add(
            ProjectAsset(
                project_id=project.id,
                kind="uploaded_image",
                storage_key=key,
                mime_type="image/webp",
                byte_size=0,
                metadata_json={},
            )
        )

    run = GenerationRun(
        project_id=project.id,
        profile=payload.settings.model_profile,
        routing_decision_json={},
        current_stage="queued",
        progress_pct=0,
        status="queued",
    )
    db.add(run)
    await db.commit()
    await db.refresh(project)

    await event_bus.publish(
        project.id,
        {"stage": "queued", "progress_pct": 0, "status": "queued", "project_id": project.id},
    )
    if payload.auto_start:
        await start_project_generation(db, project.id, sync=False)
    return await _serialize_project(db, project)


async def start_project_generation(
    db: AsyncSession,
    project_id: str,
    *,
    sync: bool = False,
    follow_up_instruction: str | None = None,
) -> GenerationRunOut:
    project = await db.scalar(select(Project).where(Project.id == project_id))
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    run = await db.scalar(
        select(GenerationRun)
        .where(GenerationRun.project_id == project_id, GenerationRun.status == "queued")
        .order_by(desc(GenerationRun.started_at))
        .limit(1)
    )
    if run is None or follow_up_instruction is not None:
        profile = str((project.settings_json or {}).get("model_profile") or "free_dev")
        run = GenerationRun(
            project_id=project_id,
            profile=profile,
            routing_decision_json={},
            current_stage="queued",
            progress_pct=0,
            status="queued",
        )
        db.add(run)
        await db.commit()
        await db.refresh(run)

    session_factory = async_sessionmaker(db.bind, expire_on_commit=False, class_=AsyncSession)
    if sync:
        await run_project_pipeline(
            project_id,
            run.id,
            session_factory,
            follow_up_instruction=follow_up_instruction,
        )
        await db.refresh(run)
    else:
        task = asyncio.create_task(
            run_project_pipeline(
                project_id,
                run.id,
                session_factory,
                follow_up_instruction=follow_up_instruction,
            )
        )
        _BACKGROUND_TASKS.add(task)
        task.add_done_callback(_BACKGROUND_TASKS.discard)

    return GenerationRunOut.model_validate(run)


async def list_projects(db: AsyncSession, limit: int = 50) -> list[ProjectOut]:
    rows = (
        await db.scalars(select(Project).order_by(desc(Project.created_at)).limit(limit))
    ).all()
    return [await _serialize_project(db, row) for row in rows]


async def get_project(db: AsyncSession, project_id: str) -> ProjectOut:
    project = await db.scalar(select(Project).where(Project.id == project_id))
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return await _serialize_project(db, project)


async def patch_project_variables(
    db: AsyncSession, project_id: str, variables: dict
) -> ProjectVersionOut:
    project = await db.scalar(select(Project).where(Project.id == project_id))
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    latest_version = await db.scalar(
        select(ProjectVersion)
        .where(ProjectVersion.project_id == project_id)
        .order_by(desc(ProjectVersion.version_no))
        .limit(1)
    )
    if latest_version is None:
        latest_version = ProjectVersion(
            project_id=project_id,
            version_no=1,
            variables_json=variables,
            lint_status="pending",
        )
        db.add(latest_version)
    else:
        merged = {**latest_version.variables_json, **variables}
        latest_version.variables_json = merged

    await db.commit()
    await db.refresh(latest_version)

    if latest_version.html_bundle_key:
        settings = get_settings()
        bundle_dir = str((settings.resolved_storage_dir / latest_version.html_bundle_key).resolve())
        headers = {"Content-Type": "application/json"}
        if settings.render_engine_secret:
            headers["x-render-secret"] = settings.render_engine_secret
        try:
            async with httpx.AsyncClient(timeout=10.0, trust_env=False) as client:
                await client.post(
                    f"{settings.render_engine_url}/internal/patch",
                    headers=headers,
                    json={"bundleDir": bundle_dir, "variables": variables},
                )
        except Exception:  # noqa: BLE001
            pass

    return ProjectVersionOut.model_validate(latest_version)


async def resolve_bundle_asset_path(
    db: AsyncSession, project_id: str, asset_path: str
) -> Path:
    project = await db.scalar(select(Project).where(Project.id == project_id))
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    latest_version = await db.scalar(
        select(ProjectVersion)
        .where(ProjectVersion.project_id == project_id)
        .order_by(desc(ProjectVersion.version_no))
        .limit(1)
    )
    if latest_version is None or not latest_version.html_bundle_key:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No compiled bundle exists yet for this project.",
        )

    clean_rel = asset_path.strip().lstrip("/\\") or "index.html"
    if ".." in Path(clean_rel).parts:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid bundle path")

    bundle_root = (get_settings().resolved_storage_dir / latest_version.html_bundle_key).resolve()
    target = (bundle_root / clean_rel).resolve()
    if bundle_root not in target.parents and target != bundle_root:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid bundle path")
    if not target.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bundle asset not found")
    return target


async def _execute_render_job(
    project_id: str,
    job_id: str,
    html_bundle_key: str,
    session_factory: async_sessionmaker[AsyncSession],
) -> None:
    settings = get_settings()
    bundle_dir = (settings.resolved_storage_dir / html_bundle_key).resolve()
    output_key = f"renders/{project_id}/{job_id}.mp4"
    output_path = (settings.resolved_storage_dir / output_key).resolve()
    output_path.parent.mkdir(parents=True, exist_ok=True)

    headers = {"Content-Type": "application/json"}
    if settings.render_engine_secret:
        headers["x-render-secret"] = settings.render_engine_secret

    await event_bus.publish(
        project_id,
        {"project_id": project_id, "stage": "rendering", "progress_pct": 15, "status": "rendering"},
    )
    try:
        async with httpx.AsyncClient(timeout=300.0, trust_env=False) as client:
            resp = await client.post(
                f"{settings.render_engine_url}/internal/render",
                headers=headers,
                json={
                    "projectId": project_id,
                    "bundleDir": str(bundle_dir),
                    "outputPath": str(output_path),
                    "fps": 30,
                    "quality": "standard",
                },
            )
            resp.raise_for_status()

        async with session_factory() as db:
            job = await db.scalar(select(RenderJob).where(RenderJob.id == job_id))
            if job:
                job.status = "completed"
                job.progress_pct = 100
                job.output_key = output_key
                job.completed_at = datetime.now(UTC)
                await db.commit()

        await event_bus.publish(
            project_id,
            {
                "project_id": project_id,
                "stage": "render_complete",
                "progress_pct": 100,
                "status": "completed",
            },
        )
    except Exception as exc:  # noqa: BLE001
        async with session_factory() as db:
            job = await db.scalar(select(RenderJob).where(RenderJob.id == job_id))
            if job:
                job.status = "failed"
                job.error_message = str(exc)
                job.completed_at = datetime.now(UTC)
                await db.commit()
        await event_bus.publish(
            project_id,
            {
                "project_id": project_id,
                "stage": "render_failed",
                "progress_pct": 0,
                "status": "failed",
                "error": str(exc),
            },
        )


async def enqueue_render_job(
    db: AsyncSession, project_id: str, *, sync: bool = False
) -> RenderJobOut:
    project = await db.scalar(select(Project).where(Project.id == project_id))
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    latest_version = await db.scalar(
        select(ProjectVersion)
        .where(ProjectVersion.project_id == project_id)
        .order_by(desc(ProjectVersion.version_no))
        .limit(1)
    )
    job = RenderJob(
        project_id=project_id,
        version_id=latest_version.id if latest_version else None,
        status="queued",
        progress_pct=0,
    )
    db.add(job)
    await db.commit()
    await db.refresh(job)

    if latest_version and latest_version.html_bundle_key:
        session_factory = async_sessionmaker(db.bind, expire_on_commit=False, class_=AsyncSession)
        if sync:
            await _execute_render_job(
                project_id, job.id, latest_version.html_bundle_key, session_factory
            )
            await db.refresh(job)
        else:
            task = asyncio.create_task(
                _execute_render_job(
                    project_id, job.id, latest_version.html_bundle_key, session_factory
                )
            )
            _BACKGROUND_TASKS.add(task)
            task.add_done_callback(_BACKGROUND_TASKS.discard)

    return RenderJobOut.model_validate(job)
