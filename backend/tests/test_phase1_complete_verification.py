import asyncio
import json
from collections.abc import AsyncGenerator
from pathlib import Path

import httpx
import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from src.core.config import get_settings
from src.core.database import Base, get_db
from src.core.events import event_bus
from src.domains.costs.models import GenerationCostEvent
from src.main import app


@pytest.fixture()
async def phase1_client(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> AsyncGenerator[tuple[httpx.AsyncClient, async_sessionmaker[AsyncSession]], None]:
    db_file = tmp_path / "phase1_verify.db"
    storage_dir = tmp_path / "storage"
    storage_dir.mkdir(parents=True, exist_ok=True)
    monkeypatch.setenv("STORAGE_LOCAL_DIR", str(storage_dir))
    get_settings.cache_clear()

    test_engine = create_async_engine(f"sqlite+aiosqlite:///{db_file.as_posix()}", future=True)
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(test_engine, expire_on_commit=False, class_=AsyncSession)

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
        yield client, session_factory

    app.dependency_overrides.clear()
    await test_engine.dispose()
    get_settings.cache_clear()


async def test_auth_signup_login_me_lifecycle(
    phase1_client: tuple[httpx.AsyncClient, async_sessionmaker[AsyncSession]],
) -> None:
    client, _ = phase1_client

    signup = await client.post(
        "/api/auth/signup",
        json={"email": "founder@framepulse.dev", "name": "Founder", "password": "strong-password"},
    )
    assert signup.status_code == 201
    token = signup.json()["access_token"]
    assert signup.json()["user"]["email"] == "founder@framepulse.dev"

    dup = await client.post(
        "/api/auth/signup",
        json={"email": "founder@framepulse.dev", "name": "Founder", "password": "strong-password"},
    )
    assert dup.status_code == 409

    bad_login = await client.post(
        "/api/auth/login",
        json={"email": "founder@framepulse.dev", "password": "wrong-password"},
    )
    assert bad_login.status_code == 401

    good_login = await client.post(
        "/api/auth/login",
        json={"email": "founder@framepulse.dev", "password": "strong-password"},
    )
    assert good_login.status_code == 200
    login_token = good_login.json()["access_token"]

    me_missing = await client.get("/api/auth/me")
    assert me_missing.status_code == 401

    me_invalid = await client.get("/api/auth/me", headers={"Authorization": "Bearer bad.token"})
    assert me_invalid.status_code == 401

    me_ok = await client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_ok.status_code == 200
    assert me_ok.json()["email"] == "founder@framepulse.dev"

    me_login = await client.get("/api/auth/me", headers={"Authorization": f"Bearer {login_token}"})
    assert me_login.status_code == 200


async def test_url_preview_normalization_and_ssrf_rejection(
    phase1_client: tuple[httpx.AsyncClient, async_sessionmaker[AsyncSession]],
) -> None:
    client, _ = phase1_client

    ok_resp = await client.post("/api/url/preview", json={"url": "example.com"})
    assert ok_resp.status_code == 200
    body = ok_resp.json()
    assert body["normalized_url"] == "https://example.com"
    assert body["domain"] == "example.com"
    assert "example.com" in body["favicon_url"]

    for unsafe in ["http://127.0.0.1", "http://169.254.169.254/latest/meta-data"]:
        bad = await client.post("/api/url/preview", json={"url": unsafe})
        assert bad.status_code == 400


async def test_project_variables_messages_render_and_sse_replay(
    phase1_client: tuple[httpx.AsyncClient, async_sessionmaker[AsyncSession]],
) -> None:
    client, _ = phase1_client

    created = await client.post(
        "/api/projects",
        json={"mode": "website", "source_url": "https://example.com"},
    )
    assert created.status_code == 201
    project_id = created.json()["id"]

    patch1 = await client.patch(
        f"/api/projects/{project_id}/variables",
        json={"variables": {"headline": "Ship 10x Faster", "accent": "#6c5ce7"}},
    )
    assert patch1.status_code == 200
    assert patch1.json()["variables_json"]["headline"] == "Ship 10x Faster"

    patch2 = await client.patch(
        f"/api/projects/{project_id}/variables",
        json={"variables": {"cta": "Start Free"}},
    )
    assert patch2.status_code == 200
    merged = patch2.json()["variables_json"]
    assert merged["headline"] == "Ship 10x Faster"
    assert merged["cta"] == "Start Free"

    fetched = await client.get(f"/api/projects/{project_id}")
    assert fetched.status_code == 200
    assert fetched.json()["latest_version"]["variables_json"] == merged

    render_resp = await client.post(f"/api/projects/{project_id}/render")
    assert render_resp.status_code == 200
    assert render_resp.json()["status"] == "queued"

    dl_before = await client.get(f"/api/projects/{project_id}/download")
    assert dl_before.status_code == 404

    sent_messages: asyncio.Queue[dict] = asyncio.Queue()
    disconnect = asyncio.Event()

    async def receive() -> dict:
        await disconnect.wait()
        return {"type": "http.disconnect"}

    async def send(message: dict) -> None:
        await sent_messages.put(message)

    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": "GET",
        "scheme": "http",
        "path": f"/api/projects/{project_id}/events",
        "raw_path": f"/api/projects/{project_id}/events".encode(),
        "query_string": b"",
        "headers": [],
        "server": ("testserver", 80),
        "client": ("127.0.0.1", 12345),
    }

    task = asyncio.create_task(app(scope, receive, send))
    try:
        start_msg = await asyncio.wait_for(sent_messages.get(), timeout=3.0)
        assert start_msg["type"] == "http.response.start"
        assert start_msg["status"] == 200
        headers = {k.decode().lower(): v.decode() for k, v in start_msg["headers"]}
        assert headers["content-type"].startswith("text/event-stream")
        assert headers["x-accel-buffering"] == "no"
        assert "no-cache" in headers["cache-control"]

        first_body = await asyncio.wait_for(sent_messages.get(), timeout=3.0)
        first_text = first_body["body"].decode()
        first_data = next(
            line for line in first_text.splitlines() if line.startswith("data:")
        )
        initial = json.loads(first_data.removeprefix("data:").strip())
        assert initial["project_id"] == project_id
        assert initial["stage"] == "queued"
        assert initial["progress_pct"] == 0

        await event_bus.publish(
            project_id,
            {
                "project_id": project_id,
                "stage": "scanning",
                "progress_pct": 15,
                "status": "running",
            },
        )
        live_body = await asyncio.wait_for(sent_messages.get(), timeout=3.0)
        live_text = live_body["body"].decode()
        live_data = next(
            line for line in live_text.splitlines() if line.startswith("data:")
        )
        live_payload = json.loads(live_data.removeprefix("data:").strip())
        assert live_payload["stage"] == "scanning"
        assert live_payload["progress_pct"] == 15
    finally:
        disconnect.set()
        task.cancel()
        await asyncio.gather(task, return_exceptions=True)

    msg_ok = await client.post(
        f"/api/projects/{project_id}/messages?sync=true",
        json={"message": "Make the hero transition snappier"},
    )
    assert msg_ok.status_code == 200
    assert msg_ok.json()["accepted"] is True

    msg_missing = await client.post(
        "/api/projects/non-existent-id/messages",
        json={"message": "Hello"},
    )
    assert msg_missing.status_code == 404


async def test_admin_costs_aggregation_across_modes_models_and_stages(
    phase1_client: tuple[httpx.AsyncClient, async_sessionmaker[AsyncSession]],
) -> None:
    client, session_factory = phase1_client

    web = (
        await client.post("/api/projects", json={"mode": "website", "source_url": "https://a.com"})
    ).json()
    prod = (
        await client.post("/api/projects", json={"mode": "product", "prompt": "Camera lens"})
    ).json()

    async with session_factory() as session:
        session.add_all(
            [
                GenerationCostEvent(
                    project_id=web["id"],
                    stage="decision_router",
                    provider="google",
                    model="gemini-decision-1",
                    input_units=1200,
                    output_units=0,
                    cost_usd=0.00012,
                    latency_ms=180,
                    confidence_score=0.91,
                ),
                GenerationCostEvent(
                    project_id=web["id"],
                    stage="codegen",
                    provider="openrouter",
                    model="deepseek/deepseek-chat",
                    input_units=2500,
                    output_units=1800,
                    cost_usd=0.0014,
                    latency_ms=2100,
                    confidence_score=0.88,
                ),
                GenerationCostEvent(
                    project_id=prod["id"],
                    stage="codegen",
                    provider="openrouter",
                    model="anthropic/claude-sonnet-4.5",
                    input_units=3000,
                    output_units=2000,
                    cost_usd=0.039,
                    latency_ms=3200,
                    confidence_score=0.95,
                ),
            ]
        )
        await session.commit()

    resp = await client.get("/api/admin/costs")
    assert resp.status_code == 200
    summary = resp.json()
    assert summary["total_events"] == 3
    assert summary["total_cost_usd"] == pytest.approx(0.04052, abs=1e-6)

    by_mode = {row["key"]: row for row in summary["by_mode"]}
    assert by_mode["website"]["events_count"] == 2
    assert by_mode["website"]["total_cost_usd"] == pytest.approx(0.00152, abs=1e-6)
    assert by_mode["product"]["events_count"] == 1
    assert by_mode["product"]["total_cost_usd"] == pytest.approx(0.039, abs=1e-6)

    by_stage = {row["key"]: row for row in summary["by_stage"]}
    assert by_stage["codegen"]["events_count"] == 2
    assert by_stage["decision_router"]["events_count"] == 1
