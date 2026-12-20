import asyncio
from collections.abc import AsyncGenerator
from pathlib import Path

import httpx
import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from src.ai.decision_router import _select_template_pack
from src.core.config import get_settings
from src.core.database import Base, get_db
from src.main import app


@pytest.fixture()
async def phase5_client(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> AsyncGenerator[httpx.AsyncClient, None]:
    db_file = tmp_path / "phase5.db"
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
        yield client

    app.dependency_overrides.clear()
    await test_engine.dispose()
    get_settings.cache_clear()


def test_template_pack_selection_diversity() -> None:
    website_packs = {
        _select_template_pack(
            "website",
            "standard",
            {"source_url": "https://resend.com", "prompt": "Developer cursor walkthrough tour"},
        ),
        _select_template_pack(
            "website",
            "standard",
            {"source_url": "https://hono.dev", "prompt": "Web framework feature grid showcase"},
        ),
        _select_template_pack(
            "website",
            "standard",
            {"source_url": "https://astro.build", "prompt": "Performance proof metrics highlight"},
        ),
        _select_template_pack(
            "website",
            "standard",
            {"source_url": "https://linear.app", "prompt": "Issue tracker app changelog"},
        ),
        _select_template_pack(
            "website",
            "simple",
            {"source_url": "", "prompt": ""},
        ),
    }
    assert len(website_packs) >= 4

    product_packs = {
        _select_template_pack(
            "product",
            "standard",
            {"prompt": "Wireless titanium headphones exploded acoustic layers"},
        ),
        _select_template_pack(
            "product",
            "standard",
            {"prompt": "Carbon fiber low-profile mechanical keyboard spec ticker"},
        ),
        _select_template_pack(
            "product",
            "standard",
            {"prompt": "Botanical glass serum dropper with warm rim light"},
        ),
        _select_template_pack(
            "product",
            "standard",
            {"prompt": "Minimalist chronograph launch countdown drop"},
        ),
        _select_template_pack(
            "product",
            "simple",
            {"prompt": ""},
        ),
    }
    assert len(product_packs) >= 5


async def test_profile_cogs_benchmark_and_pricing_matrix(
    phase5_client: httpx.AsyncClient,
) -> None:
    for mode, profile, extra in (
        ("website", "free_dev", {"source_url": "https://example.com", "prompt": "Domain tour"}),
        (
            "product",
            "balanced",
            {"prompt": "Carbon fiber mechanical keyboard spec ticker", "asset_keys": ["a.png"]},
        ),
        (
            "product",
            "flagship",
            {
                "prompt": "Matte studio espresso machine on dark stone pedestal",
                "asset_keys": ["b.png"],
            },
        ),
    ):
        created = await phase5_client.post(
            "/api/projects",
            json={
                "mode": mode,
                **extra,
                "settings": {
                    "duration_seconds": 15,
                    "voiceover_enabled": profile == "flagship",
                    "model_profile": profile,
                },
            },
        )
        assert created.status_code == 201
        pid = created.json()["id"]
        gen = await phase5_client.post(f"/api/projects/{pid}/generate?sync=true")
        assert gen.status_code == 200
        assert gen.json()["status"] == "completed"

    costs_resp = await phase5_client.get("/api/admin/costs")
    assert costs_resp.status_code == 200
    data = costs_resp.json()

    assert data["total_runs"] == 3
    assert data["avg_latency_ms"] >= 0
    profiles = {row["profile"]: row for row in data["by_profile"]}
    assert {"free_dev", "balanced", "flagship"} <= set(profiles.keys())
    assert (
        profiles["flagship"]["estimated_cloud_per_run_usd"]
        > profiles["balanced"]["estimated_cloud_per_run_usd"]
        > profiles["free_dev"]["estimated_cloud_per_run_usd"]
    )
    assert len(data["pricing_recommendations"]) == 3
    tier_profiles = {t["target_profile"] for t in data["pricing_recommendations"]}
    assert tier_profiles == {"free_dev", "balanced", "flagship"}


async def test_concurrent_api_responsiveness_during_generation(
    phase5_client: httpx.AsyncClient,
) -> None:
    project_ids: list[str] = []
    for idx in range(3):
        created = await phase5_client.post(
            "/api/projects",
            json={
                "mode": "website",
                "source_url": f"https://example{idx}.com",
                "prompt": "Cursor tour benchmark",
                "settings": {"duration_seconds": 15, "model_profile": "balanced"},
            },
        )
        assert created.status_code == 201
        project_ids.append(created.json()["id"])

    async def probe_sse(pid: str) -> None:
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
            "path": f"/api/projects/{pid}/events",
            "raw_path": f"/api/projects/{pid}/events".encode(),
            "query_string": b"",
            "headers": [],
            "server": ("testserver", 80),
            "client": ("127.0.0.1", 12345),
        }
        task = asyncio.create_task(app(scope, receive, send))
        try:
            start_msg = await asyncio.wait_for(sent_messages.get(), timeout=3.0)
            assert start_msg["status"] == 200
            first_body = await asyncio.wait_for(sent_messages.get(), timeout=3.0)
            assert b"event: stage" in first_body["body"]
        finally:
            disconnect.set()
            task.cancel()
            await asyncio.gather(task, return_exceptions=True)

    async def probe_endpoints() -> None:
        for pid in project_ids:
            hz = await phase5_client.get("/healthz")
            assert hz.status_code == 200
            lst = await phase5_client.get("/api/projects")
            assert lst.status_code == 200
            await probe_sse(pid)

    await asyncio.gather(
        *(phase5_client.post(f"/api/projects/{pid}/generate?sync=true") for pid in project_ids),
        probe_endpoints(),
    )
