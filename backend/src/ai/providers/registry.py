import json
import os
from dataclasses import dataclass, field
from typing import Any, Literal

from langchain_core.language_models.chat_models import BaseChatModel
from langchain_openai import ChatOpenAI
from langchain_openrouter import ChatOpenRouter

from src.core.config import get_settings

ProviderDriver = Literal["openrouter", "openai_compatible"]


@dataclass
class ProviderConfig:
    """Declarative route + credential definition for any official or 3rd-party AI API."""

    name: str
    driver: ProviderDriver = "openai_compatible"
    base_url: str = ""
    api_key_env: str = ""
    api_key_override: str | None = None
    default_headers: dict[str, str] = field(default_factory=dict)
    supports_openrouter_routing: bool = False
    requires_api_key: bool = True
    description: str = ""


def _default_providers() -> dict[str, ProviderConfig]:
    settings = get_settings()
    return {
        "openrouter": ProviderConfig(
            name="openrouter",
            driver="openrouter",
            base_url="https://openrouter.ai/api/v1",
            api_key_env="OPENROUTER_API_KEY",
            default_headers={
                "HTTP-Referer": settings.app_url,
                "X-Title": settings.app_name,
            },
            supports_openrouter_routing=True,
            description="Primary unified multi-model gateway via langchain-openrouter",
        ),
        "vercel_gateway": ProviderConfig(
            name="vercel_gateway",
            driver="openai_compatible",
            base_url="https://ai-gateway.vercel.sh/v1",
            api_key_env="AI_GATEWAY_API_KEY",
            description="Vercel AI Gateway OpenAI-compatible REST endpoint",
        ),
        "openai": ProviderConfig(
            name="openai",
            driver="openai_compatible",
            base_url="https://api.openai.com/v1",
            api_key_env="OPENAI_API_KEY",
            description="Official OpenAI API",
        ),
        "anthropic": ProviderConfig(
            name="anthropic",
            driver="openai_compatible",
            base_url="https://api.anthropic.com/v1/",
            api_key_env="ANTHROPIC_API_KEY",
            description="Official Anthropic OpenAI-compatible API route",
        ),
        "google": ProviderConfig(
            name="google",
            driver="openai_compatible",
            base_url="https://generativelanguage.googleapis.com/v1beta/openai/",
            api_key_env="GEMINI_API_KEY",
            description="Official Google Gemini OpenAI-compatible endpoint",
        ),
        "deepseek": ProviderConfig(
            name="deepseek",
            driver="openai_compatible",
            base_url="https://api.deepseek.com/v1",
            api_key_env="DEEPSEEK_API_KEY",
            description="Official DeepSeek API",
        ),
        "groq": ProviderConfig(
            name="groq",
            driver="openai_compatible",
            base_url="https://api.groq.com/openai/v1",
            api_key_env="GROQ_API_KEY",
            description="Groq LPU inference API",
        ),
        "together": ProviderConfig(
            name="together",
            driver="openai_compatible",
            base_url="https://api.together.xyz/v1",
            api_key_env="TOGETHER_API_KEY",
            description="Together AI inference API",
        ),
        "fireworks": ProviderConfig(
            name="fireworks",
            driver="openai_compatible",
            base_url="https://api.fireworks.ai/inference/v1",
            api_key_env="FIREWORKS_API_KEY",
            description="Fireworks AI inference API",
        ),
        "huggingface": ProviderConfig(
            name="huggingface",
            driver="openai_compatible",
            base_url="https://router.huggingface.co/v1",
            api_key_env="HF_TOKEN",
            description="Hugging Face Inference Providers router",
        ),
        "xai": ProviderConfig(
            name="xai",
            driver="openai_compatible",
            base_url="https://api.x.ai/v1",
            api_key_env="XAI_API_KEY",
            description="Official xAI Grok API",
        ),
        "ollama": ProviderConfig(
            name="ollama",
            driver="openai_compatible",
            base_url=settings.ollama_base_url,
            api_key_env="OLLAMA_API_KEY",
            api_key_override="ollama",
            requires_api_key=False,
            description="Local zero-cost Ollama OpenAI-compatible server",
        ),
    }


class ProviderRegistry:
    """Unified registry for official and 3rd-party LLM API routes using LangChain."""

    def __init__(self) -> None:
        self._providers: dict[str, ProviderConfig] = _default_providers()
        self.load_env_overrides()

    def load_env_overrides(self) -> None:
        raw = get_settings().ai_provider_overrides_json.strip()
        if not raw:
            return
        parsed = json.loads(raw)
        if not isinstance(parsed, dict):
            raise ValueError("AI_PROVIDER_OVERRIDES_JSON must be a JSON object")
        for name, spec in parsed.items():
            if not isinstance(spec, dict):
                continue
            existing = self._providers.get(name)
            if existing is None:
                self._providers[name] = ProviderConfig(
                    name=name,
                    driver=spec.get("driver", "openai_compatible"),
                    base_url=spec.get("base_url", ""),
                    api_key_env=spec.get("api_key_env", ""),
                    api_key_override=spec.get("api_key"),
                    default_headers=spec.get("default_headers", {}),
                    supports_openrouter_routing=bool(
                        spec.get("supports_openrouter_routing", False)
                    ),
                    requires_api_key=bool(spec.get("requires_api_key", True)),
                    description=spec.get("description", f"Custom route: {name}"),
                )
            else:
                self.update_route(
                    name,
                    base_url=spec.get("base_url"),
                    api_key=spec.get("api_key"),
                    api_key_env=spec.get("api_key_env"),
                    default_headers=spec.get("default_headers"),
                    driver=spec.get("driver"),
                )

    def register_provider(self, config: ProviderConfig) -> None:
        self._providers[config.name] = config

    def update_route(
        self,
        name: str,
        *,
        base_url: str | None = None,
        api_key: str | None = None,
        api_key_env: str | None = None,
        default_headers: dict[str, str] | None = None,
        driver: ProviderDriver | None = None,
    ) -> ProviderConfig:
        cfg = self._providers.get(name)
        if cfg is None:
            raise KeyError(f"Unknown provider: {name}")
        if base_url is not None:
            cfg.base_url = base_url
        if api_key is not None:
            cfg.api_key_override = api_key
        if api_key_env is not None:
            cfg.api_key_env = api_key_env
        if default_headers is not None:
            cfg.default_headers = dict(default_headers)
        if driver is not None:
            cfg.driver = driver
        return cfg

    def get_provider(self, name: str) -> ProviderConfig:
        if name not in self._providers:
            raise KeyError(f"Provider '{name}' is not registered.")
        return self._providers[name]

    def resolve_api_key(self, name: str, explicit_api_key: str | None = None) -> str | None:
        if explicit_api_key:
            return explicit_api_key
        cfg = self.get_provider(name)
        if cfg.api_key_override:
            return cfg.api_key_override
        if cfg.api_key_env:
            env_val = os.getenv(cfg.api_key_env, "").strip()
            if env_val:
                return env_val
            settings_attr = cfg.api_key_env.lower()
            settings_val = getattr(get_settings(), settings_attr, "")
            if isinstance(settings_val, str) and settings_val.strip():
                return settings_val.strip()
        if not cfg.requires_api_key:
            return "not-required"
        return None

    def is_configured(self, name: str) -> bool:
        cfg = self._providers.get(name)
        if cfg is None:
            return False
        if not cfg.requires_api_key:
            return True
        return bool(self.resolve_api_key(name))

    def list_providers(self) -> list[dict[str, Any]]:
        return [
            {
                "name": cfg.name,
                "driver": cfg.driver,
                "base_url": cfg.base_url,
                "api_key_env": cfg.api_key_env,
                "configured": self.is_configured(cfg.name),
                "requires_api_key": cfg.requires_api_key,
                "description": cfg.description,
            }
            for cfg in self._providers.values()
        ]

    def build_single_model(
        self,
        model: str,
        *,
        provider: str | None = None,
        temperature: float = 0.2,
        max_tokens: int | None = None,
        openrouter_provider: dict[str, Any] | None = None,
        fallback_models: list[str] | None = None,
        sort_by: str = "throughput",
        api_key: str | None = None,
        base_url: str | None = None,
    ) -> BaseChatModel:
        provider_name = provider or get_settings().ai_default_provider or "openrouter"
        cfg = self.get_provider(provider_name)
        resolved_key = self.resolve_api_key(provider_name, explicit_api_key=api_key)
        if cfg.requires_api_key and not resolved_key:
            raise ValueError(
                f"Missing API key for provider '{provider_name}' (expected {cfg.api_key_env})."
            )
        resolved_base = base_url or cfg.base_url

        if cfg.driver == "openrouter":
            settings = get_settings()
            provider_prefs = openrouter_provider or {"sort": sort_by, "allow_fallbacks": True}
            kwargs: dict[str, Any] = {
                "model": model,
                "api_key": resolved_key,
                "temperature": temperature,
                "app_url": settings.app_url,
                "app_title": settings.app_name,
                "openrouter_provider": provider_prefs,
            }
            if resolved_base and resolved_base != "https://openrouter.ai/api/v1":
                kwargs["base_url"] = resolved_base
            if max_tokens is not None:
                kwargs["max_tokens"] = max_tokens
            if cfg.default_headers:
                kwargs["default_headers"] = cfg.default_headers
            if fallback_models:
                kwargs["model_kwargs"] = {"models": [model, *fallback_models]}
            return ChatOpenRouter(**kwargs)

        extra_body: dict[str, Any] = {}
        if cfg.supports_openrouter_routing:
            extra_body["usage"] = {"include": True}
            extra_body["provider"] = openrouter_provider or {
                "sort": sort_by,
                "allow_fallbacks": True,
            }
            if fallback_models:
                extra_body["models"] = [model, *fallback_models]

        openai_kwargs: dict[str, Any] = {
            "model": model,
            "api_key": resolved_key,
            "base_url": resolved_base,
            "temperature": temperature,
        }
        if max_tokens is not None:
            openai_kwargs["max_tokens"] = max_tokens
        if cfg.default_headers:
            openai_kwargs["default_headers"] = cfg.default_headers
        if extra_body:
            openai_kwargs["extra_body"] = extra_body
        return ChatOpenAI(**openai_kwargs)

    def get_chat_model(
        self,
        model: str,
        *,
        provider: str | None = None,
        fallback_routes: list[tuple[str, str]] | None = None,
        temperature: float = 0.2,
        max_tokens: int | None = None,
        openrouter_provider: dict[str, Any] | None = None,
        fallback_models: list[str] | None = None,
        sort_by: str = "throughput",
        api_key: str | None = None,
        base_url: str | None = None,
    ) -> Any:
        primary = self.build_single_model(
            model,
            provider=provider,
            temperature=temperature,
            max_tokens=max_tokens,
            openrouter_provider=openrouter_provider,
            fallback_models=fallback_models,
            sort_by=sort_by,
            api_key=api_key,
            base_url=base_url,
        )
        if not fallback_routes:
            return primary

        fallbacks: list[BaseChatModel] = []
        for fb_provider, fb_model in fallback_routes:
            if self.is_configured(fb_provider):
                fallbacks.append(
                    self.build_single_model(
                        fb_model,
                        provider=fb_provider,
                        temperature=temperature,
                        max_tokens=max_tokens,
                    )
                )
        return primary.with_fallbacks(fallbacks) if fallbacks else primary


provider_registry = ProviderRegistry()


def get_chat_model(
    model: str,
    *,
    provider: str | None = None,
    fallback_routes: list[tuple[str, str]] | None = None,
    temperature: float = 0.2,
    max_tokens: int | None = None,
    openrouter_provider: dict[str, Any] | None = None,
    fallback_models: list[str] | None = None,
    sort_by: str = "throughput",
    api_key: str | None = None,
    base_url: str | None = None,
) -> Any:
    return provider_registry.get_chat_model(
        model,
        provider=provider,
        fallback_routes=fallback_routes,
        temperature=temperature,
        max_tokens=max_tokens,
        openrouter_provider=openrouter_provider,
        fallback_models=fallback_models,
        sort_by=sort_by,
        api_key=api_key,
        base_url=base_url,
    )
