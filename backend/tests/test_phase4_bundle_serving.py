from collections.abc import AsyncGenerator
from pathlib import Path

import httpx
import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from src.core.config import get_settings
from src.core.database import Base, get_db
from src.main import app


@pytest.fixture()
async def phase4_client(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> AsyncGenerator[httpx.AsyncClient, None]:
    db_file = tmp_path / "phase4.db"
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


async def test_bundle_preview_serving_and_traversal_block(
    phase4_client: httpx.AsyncClient,
) -> None:
    created = await phase4_client.post(
        "/api/projects",
        json={"mode": "website", "source_url": "https://example.com"},
    )
    assert created.status_code == 201
    project_id = created.json()["id"]

    gen = await phase4_client.post(f"/api/projects/{project_id}/generate?sync=true")
    assert gen.status_code == 200

    html_resp = await phase4_client.get(f"/api/projects/{project_id}/bundle/index.html")
    assert html_resp.status_code == 200
    assert 'data-composition-id="root"' in html_resp.text
    assert html_resp.headers.get("cache-control") == "no-store"

    gsap_resp = await phase4_client.get(f"/api/projects/{project_id}/bundle/gsap.min.js")
    assert gsap_resp.status_code == 200

    bad_resp = await phase4_client.get(f"/api/projects/{project_id}/bundle/%2e%2e/secret.txt")
    assert bad_resp.status_code in {400, 404}
