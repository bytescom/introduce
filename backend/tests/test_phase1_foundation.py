from collections.abc import AsyncGenerator
from pathlib import Path

import httpx
import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from src.core.config import get_settings
from src.core.database import Base, get_db
from src.core.security import validate_public_url
from src.main import app


@pytest.fixture()
async def test_client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> AsyncGenerator:
    db_file = tmp_path / "test.db"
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


async def test_healthz(test_client: httpx.AsyncClient) -> None:
    resp = await test_client.get("/healthz")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["service"] == "backend"
    assert body["db"] == "ok"


async def test_create_and_fetch_website_and_product_projects(
    test_client: httpx.AsyncClient,
) -> None:
    web_resp = await test_client.post(
        "/api/projects",
        json={"mode": "website", "source_url": "https://example.com"},
    )
    assert web_resp.status_code == 201
    web_data = web_resp.json()
    assert web_data["mode"] == "website"
    assert web_data["source_url"] == "https://example.com"
    assert web_data["latest_run"]["current_stage"] == "queued"

    prod_resp = await test_client.post(
        "/api/projects",
        json={"mode": "product", "prompt": "Sleek matte black espresso machine promo"},
    )
    assert prod_resp.status_code == 201
    prod_data = prod_resp.json()
    assert prod_data["mode"] == "product"

    fetch_resp = await test_client.get(f"/api/projects/{web_data['id']}")
    assert fetch_resp.status_code == 200
    assert fetch_resp.json()["id"] == web_data["id"]

    list_resp = await test_client.get("/api/projects")
    assert list_resp.status_code == 200
    assert len(list_resp.json()) == 2


async def test_admin_costs_summary(test_client: httpx.AsyncClient) -> None:
    resp = await test_client.get("/api/admin/costs")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_events"] == 0
    assert data["total_cost_usd"] == 0.0
    assert data["by_mode"] == []
    assert data["by_model"] == []
    assert data["by_stage"] == []


def test_ssrf_url_guard() -> None:
    assert validate_public_url("https://example.com/pricing") == "https://example.com/pricing"
    for bad in [
        "http://127.0.0.1:8000",
        "http://localhost:3000",
        "http://169.254.169.254/latest/meta-data",
        "file:///etc/passwd",
    ]:
        with pytest.raises(ValueError):
            validate_public_url(bad)


async def test_upload_stores_file_locally(test_client: httpx.AsyncClient) -> None:
    files = {"file": ("hero.png", b"\x89PNG\r\n\x1a\nfake-png-bytes", "image/png")}
    resp = await test_client.post("/api/uploads", files=files)
    assert resp.status_code == 201
    data = resp.json()
    assert data["filename"] == "hero.png"
    assert data["mime_type"] == "image/png"
    assert data["byte_size"] > 0
    assert data["storage_key"].startswith("uploads/temp/")
