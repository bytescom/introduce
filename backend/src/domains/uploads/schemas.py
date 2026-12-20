from pydantic import BaseModel


class UploadResponse(BaseModel):
    storage_key: str
    filename: str
    mime_type: str
    byte_size: int
