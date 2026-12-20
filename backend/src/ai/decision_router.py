import asyncio
import hashlib
import os
import time
from abc import ABC, abstractmethod
from typing import Any, Literal

from pydantic import BaseModel, Field

from src.ai.providers.catalog import get_next_escalation_model
from src.ai.providers.registry import provider_registry
from src.core.config import get_settings

CONFIDENCE_ESCALATION_THRESHOLD = 0.78


class RoutingDecision(BaseModel):
    complexity_tier: Literal["simple", "standard", "flagship"] = "standard"
    scene_coder_model: str = "deepseek/deepseek-chat-v3.2"
    scene_coder_provider: str = "openrouter"
    scene_coder_confidence: float = Field(default=0.85, ge=0.0, le=1.0)
    director_model: str = "openai/gpt-5"
    needs_bg_removal: bool = False
    needs_image_staging: bool = False
    image_gen_model: str = "black-forest-labs/FLUX.1-schnell"
    needs_video_broll: bool = False
    video_gen_model: str = "Lightricks/LTX-Video"
    template_pack: str = "website/browser-device-stage"
    decision_provider: str = "heuristic"
    decision_model: str = "heuristic-router-v1"
    escalated: bool = False
    escalation_reason: str | None = None
    latency_ms: int = 0
    cost_usd: float = 0.0


class VisualQADecision(BaseModel):
    visual_quality: int = Field(default=4, ge=1, le=5)
    has_text_overlap: bool = False
    has_clipped_product: bool = False
    has_poor_contrast: bool = False
    passed: bool = True
    confidence: float = Field(default=0.9, ge=0.0, le=1.0)
    decision_provider: str = "heuristic"
    decision_model: str = "heuristic-qa-v1"
    fix_hints: list[str] = Field(default_factory=list)
    latency_ms: int = 0
    cost_usd: float = 0.0


class DecisionProvider(ABC):
    name: str
    default_model: str

    @abstractmethod
    def is_configured(self) -> bool:
        """Return True if credentials/config allow calling this decision provider."""

    @abstractmethod
    async def route_project(self, context: dict[str, Any]) -> RoutingDecision:
        """Select models, media steps, and template pack in a single decision pass."""

    @abstractmethod
    async def evaluate_visual_qa(self, context: dict[str, Any]) -> VisualQADecision:
        """Score rendered/compiled frames against visual quality rubric."""


def _build_routing_summary(context: dict[str, Any]) -> str:
    return (
        f"mode={context.get('mode')} profile={context.get('profile')} "
        f"url={context.get('source_url') or ''} prompt={context.get('prompt') or ''} "
        f"assets={len(context.get('asset_keys') or [])}"
    )


class GeminiDecisionProvider(DecisionProvider):
    """Google Gemini Decisions API (`gemini-decision-1` via `google-genai`)."""

    name = "gemini"
    default_model = "gemini-decision-1"

    def is_configured(self) -> bool:
        key = os.getenv("GEMINI_API_KEY", "").strip() or get_settings().gemini_api_key.strip()
        return bool(key)

    async def route_project(self, context: dict[str, Any]) -> RoutingDecision:
        from google import genai

        key = os.getenv("GEMINI_API_KEY", "").strip() or get_settings().gemini_api_key.strip()
        if not key:
            raise ValueError("Missing GEMINI_API_KEY")

        started = time.perf_counter()
        client = genai.Client(api_key=key, http_options={"api_version": "v1beta"})
        decisions_api = getattr(client, "decisions", None)
        if decisions_api is None:
            raise RuntimeError("Installed google-genai client has no decisions namespace")

        summary = _build_routing_summary(context)
        result = await asyncio.to_thread(
            decisions_api.create,
            model=self.default_model,
            input=summary,
            questions={
                "complexity_tier": {
                    "type": "choice",
                    "instructions": "Classify production complexity tier.",
                    "criteria": {
                        "simple": "Single headline or clean domain showcase.",
                        "standard": "Multi-section SaaS or product launch spot.",
                        "flagship": "Complex choreography or multi-asset hero launch.",
                    },
                },
                "needs_bg_removal": {
                    "type": "noul",
                    "instructions": "Does this project need product background removal?",
                },
                "needs_image_staging": {
                    "type": "noul",
                    "instructions": "Does this project need generated product backdrop staging?",
                },
            },
        )
        latency = int((time.perf_counter() - started) * 1000)
        tier, conf = _extract_gemini_choice(result, default="standard")
        return _decision_from_tier(
            context=context,
            tier=tier,
            confidence=conf,
            needs_bg_removal=_extract_gemini_noul(result, "needs_bg_removal"),
            needs_image_staging=_extract_gemini_noul(result, "needs_image_staging"),
            provider=self.name,
            model=self.default_model,
            latency_ms=latency,
            cost_usd=0.0001,
        )

    async def evaluate_visual_qa(self, context: dict[str, Any]) -> VisualQADecision:
        from google import genai

        key = os.getenv("GEMINI_API_KEY", "").strip() or get_settings().gemini_api_key.strip()
        if not key:
            raise ValueError("Missing GEMINI_API_KEY")

        started = time.perf_counter()
        client = genai.Client(api_key=key, http_options={"api_version": "v1beta"})
        decisions_api = getattr(client, "decisions", None)
        if decisions_api is None:
            raise RuntimeError("Installed google-genai client has no decisions namespace")

        html_snippet = str(context.get("html_content", ""))[:4000]
        result = await asyncio.to_thread(
            decisions_api.create,
            model=self.default_model,
            input=html_snippet,
            questions={
                "has_text_overlap": {
                    "type": "noul",
                    "instructions": "Are text elements overlapping or unreadable?",
                },
                "has_poor_contrast": {
                    "type": "noul",
                    "instructions": "Is foreground/background contrast poor?",
                },
            },
        )
        latency = int((time.perf_counter() - started) * 1000)
        overlap = _extract_gemini_noul(result, "has_text_overlap")
        contrast = _extract_gemini_noul(result, "has_poor_contrast")
        quality = 2 if (overlap or contrast) else 5
        return VisualQADecision(
            visual_quality=quality,
            has_text_overlap=overlap,
            has_clipped_product=False,
            has_poor_contrast=contrast,
            passed=quality >= 4,
            confidence=0.9,
            decision_provider=self.name,
            decision_model=self.default_model,
            latency_ms=latency,
            cost_usd=0.0001,
        )


class OpenAIDecisionProvider(DecisionProvider):
    """OpenAI Decisions API (`gpt-6-luna` via `openai`)."""

    name = "openai"
    default_model = "gpt-6-luna"

    def is_configured(self) -> bool:
        key = os.getenv("OPENAI_API_KEY", "").strip() or get_settings().openai_api_key.strip()
        return bool(key)

    async def route_project(self, context: dict[str, Any]) -> RoutingDecision:
        from openai import OpenAI

        key = os.getenv("OPENAI_API_KEY", "").strip() or get_settings().openai_api_key.strip()
        if not key:
            raise ValueError("Missing OPENAI_API_KEY")

        started = time.perf_counter()
        client = OpenAI(api_key=key)
        decisions_api = getattr(client, "decisions", None)
        if decisions_api is None:
            raise RuntimeError("Installed openai client has no decisions namespace")

        resp = await asyncio.to_thread(
            decisions_api.create,
            model=self.default_model,
            input=_build_routing_summary(context),
            questions=[
                {
                    "name": "complexity_tier",
                    "type": "choice",
                    "instructions": "Select video production complexity tier.",
                    "choices": [
                        {"value": "simple", "description": "Basic template composition."},
                        {"value": "standard", "description": "Multi-beat SaaS/product video."},
                        {"value": "flagship", "description": "Complex custom choreography."},
                    ],
                },
                {
                    "name": "needs_bg_removal",
                    "type": "predicate",
                    "instructions": "True if uploaded product photos need background removal.",
                },
            ],
        )
        latency = int((time.perf_counter() - started) * 1000)
        tier, conf = _extract_openai_choice(resp, default="standard")
        return _decision_from_tier(
            context=context,
            tier=tier,
            confidence=conf,
            needs_bg_removal=_extract_openai_predicate(resp, "needs_bg_removal"),
            needs_image_staging=context.get("mode") == "product",
            provider=self.name,
            model=self.default_model,
            latency_ms=latency,
            cost_usd=0.00012,
        )

    async def evaluate_visual_qa(self, context: dict[str, Any]) -> VisualQADecision:
        from openai import OpenAI

        key = os.getenv("OPENAI_API_KEY", "").strip() or get_settings().openai_api_key.strip()
        if not key:
            raise ValueError("Missing OPENAI_API_KEY")

        started = time.perf_counter()
        client = OpenAI(api_key=key)
        decisions_api = getattr(client, "decisions", None)
        if decisions_api is None:
            raise RuntimeError("Installed openai client has no decisions namespace")

        resp = await asyncio.to_thread(
            decisions_api.create,
            model=self.default_model,
            input=str(context.get("html_content", ""))[:4000],
            questions=[
                {
                    "name": "has_text_overlap",
                    "type": "predicate",
                    "instructions": "True if text overlaps or clips.",
                }
            ],
        )
        latency = int((time.perf_counter() - started) * 1000)
        overlap = _extract_openai_predicate(resp, "has_text_overlap")
        quality = 2 if overlap else 5
        return VisualQADecision(
            visual_quality=quality,
            has_text_overlap=overlap,
            passed=quality >= 4,
            confidence=0.88,
            decision_provider=self.name,
            decision_model=self.default_model,
            latency_ms=latency,
            cost_usd=0.00012,
        )


class LangChainDecisionProvider(DecisionProvider):
    """Model-agnostic decision evaluator using any configured LangChain provider."""

    name = "langchain_llm"
    default_model = "openrouter/free"

    def __init__(self, provider_name: str | None = None, model_name: str | None = None) -> None:
        self.provider_name = provider_name
        if model_name:
            self.default_model = model_name

    def _target_provider(self) -> str:
        if self.provider_name and provider_registry.is_configured(self.provider_name):
            return self.provider_name
        for candidate in ("openrouter", "vercel_gateway", "openai", "google", "groq", "deepseek"):
            if provider_registry.is_configured(candidate):
                return candidate
        return get_settings().ai_default_provider

    def is_configured(self) -> bool:
        return provider_registry.is_configured(self._target_provider())

    async def route_project(self, context: dict[str, Any]) -> RoutingDecision:
        started = time.perf_counter()
        target_provider = self._target_provider()
        llm = provider_registry.get_chat_model(
            self.default_model, provider=target_provider, temperature=0.0
        )
        structured = llm.with_structured_output(RoutingDecision)
        prompt = (
            "Route this AI marketing video job into RoutingDecision JSON:\n"
            f"{_build_routing_summary(context)}"
        )
        decision = await structured.ainvoke(prompt)
        if isinstance(decision, dict):
            decision = RoutingDecision(**decision)
        decision.decision_provider = f"{self.name}:{target_provider}"
        decision.decision_model = self.default_model
        decision.latency_ms = int((time.perf_counter() - started) * 1000)
        return decision

    async def evaluate_visual_qa(self, context: dict[str, Any]) -> VisualQADecision:
        started = time.perf_counter()
        target_provider = self._target_provider()
        llm = provider_registry.get_chat_model(
            self.default_model, provider=target_provider, temperature=0.0
        )
        structured = llm.with_structured_output(VisualQADecision)
        verdict = await structured.ainvoke(
            f"Evaluate visual quality of this composition:\n{context.get('lint_report')}"
        )
        if isinstance(verdict, dict):
            verdict = VisualQADecision(**verdict)
        verdict.decision_provider = f"{self.name}:{target_provider}"
        verdict.decision_model = self.default_model
        verdict.latency_ms = int((time.perf_counter() - started) * 1000)
        return verdict


class HeuristicDecisionProvider(DecisionProvider):
    """Zero-cost deterministic calibrated router & visual QA fallback."""

    name = "heuristic"
    default_model = "heuristic-router-v1"

    def is_configured(self) -> bool:
        return True

    async def route_project(self, context: dict[str, Any]) -> RoutingDecision:
        mode = context.get("mode", "website")
        profile = context.get("profile", "free_dev")
        prompt = str(context.get("prompt") or "")
        assets = context.get("asset_keys") or []

        if profile == "flagship" or len(assets) >= 3 or len(prompt) > 220:
            tier: Literal["simple", "standard", "flagship"] = "flagship"
            conf = 0.89
        elif profile == "free_dev":
            tier = "simple"
            conf = 0.86
        else:
            tier = "standard"
            conf = 0.84

        return _decision_from_tier(
            context=context,
            tier=tier,
            confidence=conf,
            needs_bg_removal=mode == "product" and len(assets) > 0,
            needs_image_staging=mode == "product",
            provider=self.name,
            model=self.default_model,
            latency_ms=2,
            cost_usd=0.0,
        )

    async def evaluate_visual_qa(self, context: dict[str, Any]) -> VisualQADecision:
        lint_report = context.get("lint_report") or {}
        lint_ok = bool(lint_report.get("ok", True))
        html = str(context.get("html_content") or "")
        has_root = "data-composition-id" in html and "window.__timelines" in html
        passed = lint_ok and has_root
        hints: list[str] = []
        if not lint_ok:
            hints.append("Resolve @hyperframes/lint errors before preview.")
        if not has_root:
            hints.append("Ensure data-composition-id='root' and window.__timelines are present.")
        return VisualQADecision(
            visual_quality=5 if passed else 2,
            has_text_overlap=False,
            has_clipped_product=False,
            has_poor_contrast=False,
            passed=passed,
            confidence=0.94 if passed else 0.82,
            decision_provider=self.name,
            decision_model="heuristic-qa-v1",
            fix_hints=hints,
            latency_ms=1,
            cost_usd=0.0,
        )


def _extract_gemini_choice(result: Any, default: str) -> tuple[str, float]:
    answers = getattr(result, "answers", None) or {}
    item = answers.get("complexity_tier") if isinstance(answers, dict) else None
    val = getattr(item, "selected", None) or getattr(item, "value", None) or default
    conf = float(getattr(item, "confidence", 0.85) or 0.85)
    return str(val), conf


def _extract_gemini_noul(result: Any, key: str) -> bool:
    answers = getattr(result, "answers", None) or {}
    item = answers.get(key) if isinstance(answers, dict) else None
    prob = float(getattr(item, "probability", 0.0) or 0.0)
    return prob >= 0.5


def _extract_openai_choice(resp: Any, default: str) -> tuple[str, float]:
    for ans in getattr(resp, "answers", []) or []:
        if getattr(ans, "name", "") == "complexity_tier":
            outputs = getattr(ans, "outputs", None) or {}
            if isinstance(outputs, dict):
                return str(outputs.get("choice", default)), float(outputs.get("confidence", 0.85))
    return default, 0.85


def _extract_openai_predicate(resp: Any, name: str) -> bool:
    for ans in getattr(resp, "answers", []) or []:
        if getattr(ans, "name", "") == name:
            outputs = getattr(ans, "outputs", None) or {}
            if isinstance(outputs, dict):
                return float(outputs.get("probability", 0.0)) >= 0.5
    return False


_WEBSITE_TEMPLATES = (
    "website/browser-device-stage",
    "website/app-showcase",
    "website/cursor-zoom",
    "website/cta-lockup",
    "website/feature-grid-pulse",
    "website/social-proof-strip",
)

_PRODUCT_TEMPLATES = (
    "product/product-turntable",
    "product/exploded-stack",
    "product/orbit-card",
    "product/glass-hero",
    "product/spec-ticker",
    "product/launch-countdown-cta",
)


def _select_template_pack(mode: str, tier: str, context: dict[str, Any]) -> str:
    """Select an appropriate HTML/GSAP template pack from cues or stable hash."""
    source_url = str(context.get("source_url") or "")
    prompt = str(context.get("prompt") or "")
    combined = f"{source_url} {prompt}".strip().lower()

    if mode == "product":
        if any(k in combined for k in ("exploded", "layer", "headphone")):
            return "product/exploded-stack"
        if any(k in combined for k in ("orbit", "callout")):
            return "product/orbit-card"
        if any(k in combined for k in ("glass", "serum", "skincare")):
            return "product/glass-hero"
        if any(k in combined for k in ("spec", "keyboard", "watch")):
            return "product/spec-ticker"
        if any(k in combined for k in ("countdown", "drop")):
            return "product/launch-countdown-cta"
        if not prompt.strip():
            return "product/product-turntable"
        digest = int(hashlib.sha256(combined.encode("utf-8")).hexdigest(), 16)
        return _PRODUCT_TEMPLATES[digest % len(_PRODUCT_TEMPLATES)]

    if any(k in combined for k in ("cursor", "tour")):
        return "website/cursor-zoom"
    if any(k in combined for k in ("feature", "grid")):
        return "website/feature-grid-pulse"
    if any(k in combined for k in ("proof", "metric")):
        return "website/social-proof-strip"
    if any(k in combined for k in ("cta", "launch")):
        return "website/cta-lockup"
    if any(k in combined for k in ("app", "changelog")):
        return "website/app-showcase"
    if not combined:
        return "website/browser-device-stage"
    if tier == "simple":
        digest = int(hashlib.sha256(combined.encode("utf-8")).hexdigest(), 16)
        return _WEBSITE_TEMPLATES[digest % len(_WEBSITE_TEMPLATES)]
    digest = int(hashlib.sha256(combined.encode("utf-8")).hexdigest(), 16)
    return _WEBSITE_TEMPLATES[digest % len(_WEBSITE_TEMPLATES)]


def _decision_from_tier(
    *,
    context: dict[str, Any],
    tier: str,
    confidence: float,
    needs_bg_removal: bool,
    needs_image_staging: bool,
    provider: str,
    model: str,
    latency_ms: int,
    cost_usd: float,
) -> RoutingDecision:
    mode = str(context.get("mode", "website"))
    profile = context.get("profile", "free_dev")

    if profile == "free_dev":
        coder = "openrouter/free"
        director = "openrouter/free"
    elif tier == "flagship" or profile == "flagship":
        coder = "anthropic/claude-sonnet-4.5"
        director = "google/gemini-2.5-pro"
    elif tier == "simple":
        coder = "deepseek/deepseek-chat-v3.2"
        director = "google/gemini-2.5-flash"
    else:
        coder = "deepseek/deepseek-chat-v3.2"
        director = "openai/gpt-5"

    template_pack = _select_template_pack(mode, tier, context)
    normalized_tier: Literal["simple", "standard", "flagship"] = (
        tier if tier in {"simple", "standard", "flagship"} else "standard"
    )

    return RoutingDecision(
        complexity_tier=normalized_tier,
        scene_coder_model=coder,
        scene_coder_provider=get_settings().ai_default_provider or "openrouter",
        scene_coder_confidence=confidence,
        director_model=director,
        needs_bg_removal=needs_bg_removal,
        needs_image_staging=needs_image_staging,
        image_gen_model=(
            "fal-ai/flux-pro/kontext"
            if profile == "flagship"
            else "black-forest-labs/FLUX.1-schnell"
        ),
        needs_video_broll=profile == "flagship",
        video_gen_model=(
            "fal-ai/kling-video/v2/master/image-to-video"
            if profile == "flagship"
            else "Lightricks/LTX-Video"
        ),
        template_pack=template_pack,
        decision_provider=provider,
        decision_model=model,
        latency_ms=latency_ms,
        cost_usd=cost_usd,
    )


class DecisionRouter:
    """Multi-provider Decision Engine with failover and <0.78 confidence escalation."""

    def __init__(self) -> None:
        self._providers: dict[str, DecisionProvider] = {}
        self._order: list[str] = [
            p.strip()
            for p in get_settings().decision_provider_order.split(",")
            if p.strip()
        ]
        self._register_defaults()

    def _register_defaults(self) -> None:
        for provider in (
            GeminiDecisionProvider(),
            OpenAIDecisionProvider(),
            LangChainDecisionProvider(),
            HeuristicDecisionProvider(),
        ):
            self.register_provider(provider)

    def register_provider(self, provider: DecisionProvider) -> None:
        self._providers[provider.name] = provider
        if provider.name not in self._order:
            self._order.insert(0, provider.name)

    def set_provider_order(self, order: list[str]) -> None:
        self._order = list(order)

    def list_providers(self) -> list[dict[str, Any]]:
        return [
            {
                "name": name,
                "default_model": self._providers[name].default_model,
                "configured": self._providers[name].is_configured(),
                "priority_index": idx,
            }
            for idx, name in enumerate(self._order)
            if name in self._providers
        ]

    def _ordered_configured(self) -> list[DecisionProvider]:
        ordered: list[DecisionProvider] = []
        for name in self._order:
            prov = self._providers.get(name)
            if prov is not None and prov.is_configured():
                ordered.append(prov)
        return ordered

    async def route_project(self, context: dict[str, Any]) -> RoutingDecision:
        last_err: Exception | None = None
        decision: RoutingDecision | None = None
        for prov in self._ordered_configured():
            try:
                decision = await prov.route_project(context)
                break
            except Exception as exc:  # noqa: BLE001
                last_err = exc
                continue

        if decision is None:
            raise RuntimeError(f"All decision providers failed: {last_err}")

        if decision.scene_coder_confidence < CONFIDENCE_ESCALATION_THRESHOLD:
            promoted = get_next_escalation_model(decision.scene_coder_model)
            decision.escalation_reason = (
                f"Confidence {decision.scene_coder_confidence:.2f} < "
                f"{CONFIDENCE_ESCALATION_THRESHOLD:.2f}: "
                f"promoted {decision.scene_coder_model} -> {promoted}"
            )
            decision.scene_coder_model = promoted
            decision.escalated = True

        return decision

    async def evaluate_visual_qa(self, context: dict[str, Any]) -> VisualQADecision:
        last_err: Exception | None = None
        for prov in self._ordered_configured():
            try:
                return await prov.evaluate_visual_qa(context)
            except Exception as exc:  # noqa: BLE001
                last_err = exc
                continue
        raise RuntimeError(f"All decision QA providers failed: {last_err}")


decision_router = DecisionRouter()
