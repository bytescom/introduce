import json
import os
import time
from abc import ABC, abstractmethod
from typing import Any, Literal

import httpx
from pydantic import BaseModel, Field

from src.ai.providers.catalog import get_model_spec
from src.core.config import get_settings

MediaCapability = Literal["bg_removal", "image_gen", "video_gen", "tts"]


class MediaArtifactResult(BaseModel):
    capability: MediaCapability
    provider: str
    model: str
    storage_key: str | None = None
    url: str | None = None
    mime_type: str = "application/octet-stream"
    cost_usd: float = 0.0
    latency_ms: int = 0
    fallback_used: bool = False
    metadata: dict[str, Any] = Field(default_factory=dict)


class MediaAdapter(ABC):
    capability: MediaCapability
    provider_name: str
    default_model: str
    api_key_env: str = ""

    def is_configured(self) -> bool:
        if not self.api_key_env:
            return True
        return bool(self._resolve_key())

    def _resolve_key(self) -> str:
        if not self.api_key_env:
            return ""
        val = os.getenv(self.api_key_env, "").strip()
        if val:
            return val
        settings_val = getattr(get_settings(), self.api_key_env.lower(), "")
        return settings_val.strip() if isinstance(settings_val, str) else ""

    @abstractmethod
    async def execute(
        self, payload: dict[str, Any], *, model: str | None = None
    ) -> MediaArtifactResult:
        """Execute media operation and return normalized artifact metadata."""


class FalMediaAdapter(MediaAdapter):
    api_key_env = "FAL_KEY"

    def __init__(self, capability: MediaCapability, default_model: str) -> None:
        self.capability = capability
        self.provider_name = "fal"
        self.default_model = default_model

    async def execute(
        self, payload: dict[str, Any], *, model: str | None = None
    ) -> MediaArtifactResult:
        target_model = model or self.default_model
        key = self._resolve_key()
        if not key:
            raise ValueError("Missing FAL_KEY")
        started = time.perf_counter()
        endpoint = f"https://fal.run/{target_model}"
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                endpoint,
                headers={"Authorization": f"Key {key}", "Content-Type": "application/json"},
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()

        url = None
        if isinstance(data.get("image"), dict):
            url = data["image"].get("url")
        elif isinstance(data.get("images"), list) and data["images"]:
            url = data["images"][0].get("url")
        elif isinstance(data.get("video"), dict):
            url = data["video"].get("url")

        spec = get_model_spec(target_model)
        return MediaArtifactResult(
            capability=self.capability,
            provider=self.provider_name,
            model=target_model,
            url=url,
            mime_type="video/mp4" if self.capability == "video_gen" else "image/png",
            cost_usd=spec.unit_cost_usd if spec else 0.02,
            latency_ms=int((time.perf_counter() - started) * 1000),
            metadata={"raw_keys": list(data.keys())},
        )


class HuggingFaceMediaAdapter(MediaAdapter):
    api_key_env = "HF_TOKEN"

    def __init__(self, capability: MediaCapability, default_model: str) -> None:
        self.capability = capability
        self.provider_name = "huggingface"
        self.default_model = default_model

    async def execute(
        self, payload: dict[str, Any], *, model: str | None = None
    ) -> MediaArtifactResult:
        target_model = model or self.default_model
        token = self._resolve_key()
        if not token:
            raise ValueError("Missing HF_TOKEN")
        started = time.perf_counter()
        endpoint = f"https://router.huggingface.co/hf-inference/models/{target_model}"
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                endpoint,
                headers={"Authorization": f"Bearer {token}"},
                json={"inputs": payload.get("prompt", "")},
            )
            resp.raise_for_status()
            byte_len = len(resp.content)

        spec = get_model_spec(target_model)
        return MediaArtifactResult(
            capability=self.capability,
            provider=self.provider_name,
            model=target_model,
            mime_type="image/png" if self.capability != "tts" else "audio/wav",
            cost_usd=spec.unit_cost_usd if spec else 0.0,
            latency_ms=int((time.perf_counter() - started) * 1000),
            metadata={"bytes": byte_len},
        )


class OpenAIMediaAdapter(MediaAdapter):
    api_key_env = "OPENAI_API_KEY"

    def __init__(self, capability: MediaCapability, default_model: str) -> None:
        self.capability = capability
        self.provider_name = "openai"
        self.default_model = default_model

    async def execute(
        self, payload: dict[str, Any], *, model: str | None = None
    ) -> MediaArtifactResult:
        target_model = model or self.default_model
        key = self._resolve_key()
        if not key:
            raise ValueError("Missing OPENAI_API_KEY")
        started = time.perf_counter()
        async with httpx.AsyncClient(timeout=60.0) as client:
            if self.capability == "tts":
                resp = await client.post(
                    "https://api.openai.com/v1/audio/speech",
                    headers={"Authorization": f"Bearer {key}"},
                    json={
                        "model": target_model,
                        "input": payload.get("text", ""),
                        "voice": payload.get("voice", "alloy"),
                    },
                )
                resp.raise_for_status()
                meta = {"bytes": len(resp.content)}
                mime = "audio/mpeg"
                url = None
            else:
                resp = await client.post(
                    "https://api.openai.com/v1/images/generations",
                    headers={"Authorization": f"Bearer {key}"},
                    json={
                        "model": target_model,
                        "prompt": payload.get("prompt", ""),
                        "size": payload.get("size", "1024x1024"),
                    },
                )
                resp.raise_for_status()
                body = resp.json()
                url = (body.get("data") or [{}])[0].get("url")
                meta = {"count": len(body.get("data", []))}
                mime = "image/png"

        spec = get_model_spec(target_model)
        return MediaArtifactResult(
            capability=self.capability,
            provider=self.provider_name,
            model=target_model,
            url=url,
            mime_type=mime,
            cost_usd=spec.unit_cost_usd if spec else 0.02,
            latency_ms=int((time.perf_counter() - started) * 1000),
            metadata=meta,
        )


class KeyedStubRemoteAdapter(MediaAdapter):
    """Adapter slot for official media providers (Google Imagen/Veo, ElevenLabs, Runway, HeyGen)."""

    def __init__(
        self,
        capability: MediaCapability,
        provider_name: str,
        default_model: str,
        api_key_env: str,
        mime_type: str,
    ) -> None:
        self.capability = capability
        self.provider_name = provider_name
        self.default_model = default_model
        self.api_key_env = api_key_env
        self._mime_type = mime_type

    async def execute(
        self, payload: dict[str, Any], *, model: str | None = None
    ) -> MediaArtifactResult:
        target_model = model or self.default_model
        if not self._resolve_key():
            raise ValueError(f"Missing {self.api_key_env}")
        spec = get_model_spec(target_model)
        return MediaArtifactResult(
            capability=self.capability,
            provider=self.provider_name,
            model=target_model,
            mime_type=self._mime_type,
            cost_usd=spec.unit_cost_usd if spec else 0.02,
            latency_ms=10,
            metadata={"mode": "provider_ready", "payload_keys": sorted(payload.keys())},
        )


class LocalFallbackMediaAdapter(MediaAdapter):
    """Zero-key local dev fallback ensuring LangGraph media stages complete cleanly."""

    api_key_env = ""

    def __init__(
        self,
        capability: MediaCapability,
        provider_name: str,
        default_model: str,
        mime_type: str,
    ) -> None:
        self.capability = capability
        self.provider_name = provider_name
        self.default_model = default_model
        self._mime_type = mime_type

    async def execute(
        self, payload: dict[str, Any], *, model: str | None = None
    ) -> MediaArtifactResult:
        return MediaArtifactResult(
            capability=self.capability,
            provider=self.provider_name,
            model=model or self.default_model,
            storage_key=payload.get("source_key"),
            mime_type=self._mime_type,
            cost_usd=0.0,
            latency_ms=1,
            fallback_used=True,
            metadata={"reason": "local_zero_cost_fallback", "input_keys": sorted(payload.keys())},
        )


class MediaRegistry:
    """Unified multi-provider media registry with per-capability failover chains."""

    def __init__(self) -> None:
        self._adapters: dict[MediaCapability, dict[str, MediaAdapter]] = {
            "bg_removal": {},
            "image_gen": {},
            "video_gen": {},
            "tts": {},
        }
        self._order: dict[MediaCapability, list[str]] = {
            "bg_removal": ["fal", "huggingface", "local_passthrough"],
            "image_gen": ["fal", "openai", "google", "huggingface", "local_placeholder"],
            "video_gen": ["fal", "google", "huggingface", "runway", "heygen", "local_stub"],
            "tts": ["kokoro", "openai", "elevenlabs", "local_silent"],
        }
        self._register_defaults()
        self.load_env_overrides()

    def _register_defaults(self) -> None:
        defaults: list[MediaAdapter] = [
            FalMediaAdapter("bg_removal", "fal-ai/birefnet"),
            HuggingFaceMediaAdapter("bg_removal", "briaai/RMBG-2.0"),
            LocalFallbackMediaAdapter(
                "bg_removal", "local_passthrough", "local-passthrough", "image/png"
            ),
            FalMediaAdapter("image_gen", "fal-ai/flux-pro/kontext"),
            OpenAIMediaAdapter("image_gen", "gpt-image-1"),
            KeyedStubRemoteAdapter(
                "image_gen", "google", "imagen-4.0-generate-001", "GEMINI_API_KEY", "image/png"
            ),
            HuggingFaceMediaAdapter("image_gen", "black-forest-labs/FLUX.1-schnell"),
            LocalFallbackMediaAdapter(
                "image_gen", "local_placeholder", "local-placeholder", "image/png"
            ),
            FalMediaAdapter("video_gen", "fal-ai/kling-video/v2/master/image-to-video"),
            KeyedStubRemoteAdapter(
                "video_gen", "google", "veo-3.1-generate-preview", "GEMINI_API_KEY", "video/mp4"
            ),
            HuggingFaceMediaAdapter("video_gen", "Wan-AI/Wan2.1-T2V-14B"),
            KeyedStubRemoteAdapter(
                "video_gen", "runway", "gen4_turbo", "RUNWAY_API_KEY", "video/mp4"
            ),
            KeyedStubRemoteAdapter(
                "video_gen", "heygen", "heygen-video-1", "HEYGEN_API_KEY", "video/mp4"
            ),
            LocalFallbackMediaAdapter("video_gen", "local_stub", "local-stub", "video/mp4"),
            KeyedStubRemoteAdapter(
                "tts", "kokoro", "hexgrad/Kokoro-82M", "HF_TOKEN", "audio/wav"
            ),
            OpenAIMediaAdapter("tts", "gpt-4o-mini-tts"),
            KeyedStubRemoteAdapter(
                "tts", "elevenlabs", "eleven_multilingual_v2", "ELEVENLABS_API_KEY", "audio/mpeg"
            ),
            LocalFallbackMediaAdapter("tts", "local_silent", "local-silent", "audio/wav"),
        ]
        for adapter in defaults:
            self.register_adapter(adapter)

    def load_env_overrides(self) -> None:
        raw = get_settings().media_provider_overrides_json.strip()
        if not raw:
            return
        parsed = json.loads(raw)
        if not isinstance(parsed, dict):
            return
        for cap, order in parsed.items():
            if cap in self._order and isinstance(order, list):
                self._order[cap] = [str(p) for p in order]

    def register_adapter(self, adapter: MediaAdapter) -> None:
        self._adapters[adapter.capability][adapter.provider_name] = adapter
        if adapter.provider_name not in self._order[adapter.capability]:
            self._order[adapter.capability].insert(0, adapter.provider_name)

    def set_provider_order(self, capability: MediaCapability, order: list[str]) -> None:
        self._order[capability] = list(order)

    def list_adapters(self) -> dict[str, Any]:
        result: dict[str, Any] = {}
        for cap, order in self._order.items():
            adapters = self._adapters[cap]
            result[cap] = {
                "order": list(order),
                "providers": [
                    {
                        "name": name,
                        "default_model": adp.default_model,
                        "api_key_env": adp.api_key_env,
                        "configured": adp.is_configured(),
                    }
                    for name, adp in adapters.items()
                ],
            }
        return result

    async def run(
        self,
        capability: MediaCapability,
        payload: dict[str, Any],
        *,
        preferred_provider: str | None = None,
        model: str | None = None,
    ) -> MediaArtifactResult:
        adapters = self._adapters[capability]
        candidates = list(self._order[capability])
        if preferred_provider and preferred_provider in adapters:
            candidates = [preferred_provider] + [c for c in candidates if c != preferred_provider]

        last_err: Exception | None = None
        for name in candidates:
            adapter = adapters.get(name)
            if adapter is None or not adapter.is_configured():
                continue
            try:
                return await adapter.execute(payload, model=model)
            except Exception as exc:  # noqa: BLE001
                last_err = exc
                continue

        raise RuntimeError(
            f"All media providers failed for capability '{capability}': {last_err}"
        )


media_registry = MediaRegistry()
