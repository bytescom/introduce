from collections.abc import AsyncGenerator
from pathlib import Path

from sqlalchemy import text
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from src.core.config import get_settings


class Base(DeclarativeBase):
    """Shared SQLAlchemy 2.0 declarative base."""


def _ensure_sqlite_parent_dir(db_url: str) -> None:
    prefix = "sqlite+aiosqlite:///"
    if db_url.startswith(prefix):
        raw_path = db_url[len(prefix) :]
        if raw_path and raw_path != ":memory:":
            Path(raw_path).parent.mkdir(parents=True, exist_ok=True)


def build_engine(database_url: str | None = None) -> AsyncEngine:
    url = database_url or get_settings().resolved_database_url
    _ensure_sqlite_parent_dir(url)
    return create_async_engine(url, echo=False, future=True)


engine = build_engine()
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session


async def check_db_connection(db_engine: AsyncEngine | None = None) -> bool:
    target = db_engine or engine
    async with target.connect() as conn:
        await conn.execute(text("SELECT 1"))
    return True
