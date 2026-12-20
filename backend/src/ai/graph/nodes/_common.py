from typing import Any

from src.core.config import get_settings
from src.core.events import event_bus


async def emit_stage(
    project_id: str,
    stage: str,
    progress_pct: int,
    *,
    status: str = "running",
    extra: dict[str, Any] | None = None,
) -> None:
    payload: dict[str, Any] = {
        "project_id": project_id,
        "stage": stage,
        "progress_pct": progress_pct,
        "status": status,
    }
    if extra:
        payload.update(extra)
    await event_bus.publish(project_id, payload)


def render_engine_headers() -> dict[str, str]:
    secret = get_settings().render_engine_secret
    headers = {"Content-Type": "application/json"}
    if secret:
        headers["x-render-secret"] = secret
    return headers
