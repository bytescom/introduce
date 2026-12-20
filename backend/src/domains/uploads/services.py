import re
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status

from src.core.storage import get_storage
from src.domains.uploads.schemas import UploadResponse

_ALLOWED_MIME_PREFIXES = ("image/", "video/", "audio/")
_MAX_UPLOAD_BYTES = 25 * 1024 * 1024


def _safe_filename(name: str) -> str:
    stem = Path(name).stem
    suffix = Path(name).suffix.lower()
    cleaned_stem = re.sub(r"[^a-zA-Z0-9_-]+", "-", stem).strip("-") or "asset"
    cleaned_suffix = re.sub(r"[^a-zA-Z0-9.]+", "", suffix)[:12]
    return f"{cleaned_stem[:48]}{cleaned_suffix}"


async def store_upload(file: UploadFile, project_id: str | None = None) -> UploadResponse:
    content_type = (file.content_type or "application/octet-stream").lower()
    if not content_type.startswith(_ALLOWED_MIME_PREFIXES):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported upload MIME type: {content_type}",
        )

    data = await file.read()
    if not data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty",
        )
    if len(data) > _MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Uploaded file exceeds 25 MB limit",
        )

    safe_name = _safe_filename(file.filename or "upload.bin")
    folder = f"uploads/{project_id}" if project_id else "uploads/temp"
    key = f"{folder}/{uuid.uuid4().hex[:12]}-{safe_name}"

    storage = get_storage()
    stored_key = await storage.save_bytes(key, data)
    return UploadResponse(
        storage_key=stored_key,
        filename=safe_name,
        mime_type=content_type,
        byte_size=len(data),
    )
