from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# backend/src/core/config.py -> parents[3] is monorepo root
REPO_ROOT = Path(__file__).resolve().parents[3]
BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Application settings loaded from .env with zero-Docker local defaults."""

    model_config = SettingsConfigDict(
        env_file=(str(REPO_ROOT / ".env"), str(BACKEND_DIR / ".env")),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "FramePulse"
    app_url: str = "http://localhost:3000"
    backend_host: str = "127.0.0.1"
    backend_port: int = 8000

    database_url: str = "sqlite+aiosqlite:///storage/framepulse.db"
    storage_backend: str = "local"
    storage_local_dir: str = "storage"
    event_bus_backend: str = "memory"

    render_engine_url: str = "http://127.0.0.1:4100"
    render_engine_secret: str = "dev-render-secret"
    jwt_secret: str = "dev-jwt-secret-change-in-prod"
    cors_origins: str = "http://localhost:3000"

    ai_default_profile: str = "free_dev"
    ai_default_provider: str = "openrouter"
    ai_provider_overrides_json: str = ""
    decision_provider_order: str = "gemini,openai,langchain_llm,heuristic"
    media_provider_overrides_json: str = ""

    openrouter_api_key: str = ""
    gemini_api_key: str = ""
    openai_api_key: str = ""
    ai_gateway_api_key: str = ""
    anthropic_api_key: str = ""
    deepseek_api_key: str = ""
    groq_api_key: str = ""
    together_api_key: str = ""
    fireworks_api_key: str = ""
    xai_api_key: str = ""
    ollama_api_key: str = ""
    ollama_base_url: str = "http://127.0.0.1:11434/v1"

    fal_key: str = ""
    hf_token: str = ""
    elevenlabs_api_key: str = ""
    runway_api_key: str = ""
    heygen_api_key: str = ""

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def resolved_storage_dir(self) -> Path:
        raw = Path(self.storage_local_dir)
        return raw if raw.is_absolute() else (REPO_ROOT / raw).resolve()

    @property
    def resolved_database_url(self) -> str:
        prefix = "sqlite+aiosqlite:///"
        if self.database_url.startswith(prefix):
            db_part = self.database_url[len(prefix) :]
            if db_part == ":memory:":
                return self.database_url
            db_path = Path(db_part)
            if not db_path.is_absolute():
                db_path = (REPO_ROOT / db_path).resolve()
            return f"{prefix}{db_path.as_posix()}"
        return self.database_url


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
