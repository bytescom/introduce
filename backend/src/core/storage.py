from abc import ABC, abstractmethod
from pathlib import Path

from src.core.config import get_settings


class StorageBackend(ABC):
    """Swappable storage abstraction (local storage/ in dev -> R2/S3 in prod)."""

    @abstractmethod
    async def save_bytes(self, key: str, data: bytes) -> str:
        """Persist bytes under the given relative key and return the key."""

    @abstractmethod
    async def read_bytes(self, key: str) -> bytes:
        """Read bytes for the given relative key."""

    @abstractmethod
    def get_path(self, key: str) -> Path:
        """Return resolved local filesystem path if backed by local disk."""

    @abstractmethod
    async def delete(self, key: str) -> None:
        """Remove object if present."""


class LocalStorageBackend(StorageBackend):
    """Local filesystem storage rooted inside storage/."""

    def __init__(self, base_dir: Path | None = None) -> None:
        self.base_dir = (base_dir or get_settings().resolved_storage_dir).resolve()
        self.base_dir.mkdir(parents=True, exist_ok=True)

    def _resolve_key(self, key: str) -> Path:
        clean = key.lstrip("/\\")
        target = (self.base_dir / clean).resolve()
        if self.base_dir not in target.parents and target != self.base_dir:
            raise ValueError(f"Invalid storage key outside root: {key}")
        return target

    async def save_bytes(self, key: str, data: bytes) -> str:
        target = self._resolve_key(key)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        return key.lstrip("/\\").replace("\\", "/")

    async def read_bytes(self, key: str) -> bytes:
        target = self._resolve_key(key)
        if not target.exists():
            raise FileNotFoundError(f"Storage key not found: {key}")
        return target.read_bytes()

    def get_path(self, key: str) -> Path:
        return self._resolve_key(key)

    async def delete(self, key: str) -> None:
        target = self._resolve_key(key)
        if target.exists():
            target.unlink()


def get_storage() -> StorageBackend:
    settings = get_settings()
    if settings.storage_backend == "local":
        return LocalStorageBackend(settings.resolved_storage_dir)
    if settings.storage_backend in {"r2", "s3"}:
        raise RuntimeError(
            "Cloudflare R2 / S3 storage backend is reserved for deployment; "
            "use STORAGE_BACKEND=local in zero-Docker local dev."
        )
    raise ValueError(f"Unsupported STORAGE_BACKEND: {settings.storage_backend}")
