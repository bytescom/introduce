from fastapi import APIRouter, File, Form, UploadFile, status

from src.domains.uploads.schemas import UploadResponse
from src.domains.uploads.services import store_upload

router = APIRouter(prefix="/api/uploads", tags=["uploads"])


@router.post("", response_model=UploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_asset(
    file: UploadFile = File(...),
    project_id: str | None = Form(default=None),
) -> UploadResponse:
    return await store_upload(file, project_id=project_id)
