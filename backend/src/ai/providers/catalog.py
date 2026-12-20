from dataclasses import dataclass
from typing import Literal

ModelCategory = Literal["llm", "image", "video", "audio", "decision"]
LatencyClass = Literal["ultra_low", "low", "medium", "high"]


@dataclass(frozen=True)
class ModelSpec:
    id: str
    display_name: str
    category: ModelCategory
    default_provider: str
    tier: str
    capabilities: tuple[str, ...]
    cost_per_1m_in: float = 0.0
    cost_per_1m_out: float = 0.0
    unit_cost_usd: float = 0.0
    latency_class: LatencyClass = "medium"
    escalation_target: str | None = None


CATALOG: dict[str, ModelSpec] = {
    # --- Top 10 LLMs (Coding HTML/GSAP, Storyboarding & Vision) ---
    "anthropic/claude-opus-4.6": ModelSpec(
        id="anthropic/claude-opus-4.6",
        display_name="Claude Opus 4.6",
        category="llm",
        default_provider="openrouter",
        tier="flagship",
        capabilities=("coding", "vision", "choreography"),
        cost_per_1m_in=15.0,
        cost_per_1m_out=75.0,
        latency_class="high",
        escalation_target=None,
    ),
    "anthropic/claude-sonnet-4.5": ModelSpec(
        id="anthropic/claude-sonnet-4.5",
        display_name="Claude Sonnet 4.5",
        category="llm",
        default_provider="openrouter",
        tier="mid_high",
        capabilities=("coding", "vision", "structured_output"),
        cost_per_1m_in=3.0,
        cost_per_1m_out=15.0,
        latency_class="medium",
        escalation_target="anthropic/claude-opus-4.6",
    ),
    "google/gemini-2.5-pro": ModelSpec(
        id="google/gemini-2.5-pro",
        display_name="Gemini 2.5 Pro",
        category="llm",
        default_provider="openrouter",
        tier="mid_high",
        capabilities=("coding", "vision", "planning", "qa"),
        cost_per_1m_in=1.25,
        cost_per_1m_out=10.0,
        latency_class="medium",
        escalation_target="anthropic/claude-sonnet-4.5",
    ),
    "openai/gpt-5": ModelSpec(
        id="openai/gpt-5",
        display_name="GPT-5",
        category="llm",
        default_provider="openrouter",
        tier="mid",
        capabilities=("storyboarding", "copywriting", "coding", "structured_output"),
        cost_per_1m_in=2.0,
        cost_per_1m_out=8.0,
        latency_class="medium",
        escalation_target="anthropic/claude-sonnet-4.5",
    ),
    "google/gemini-2.5-flash": ModelSpec(
        id="google/gemini-2.5-flash",
        display_name="Gemini 2.5 Flash",
        category="llm",
        default_provider="openrouter",
        tier="ultra_low",
        capabilities=("vision", "planning", "structured_output"),
        cost_per_1m_in=0.15,
        cost_per_1m_out=0.60,
        latency_class="ultra_low",
        escalation_target="google/gemini-2.5-pro",
    ),
    "deepseek/deepseek-chat-v3.2": ModelSpec(
        id="deepseek/deepseek-chat-v3.2",
        display_name="DeepSeek V3.2",
        category="llm",
        default_provider="openrouter",
        tier="ultra_low",
        capabilities=("coding", "structured_output"),
        cost_per_1m_in=0.27,
        cost_per_1m_out=1.10,
        latency_class="low",
        escalation_target="google/gemini-2.5-pro",
    ),
    "anthropic/claude-haiku-4.5": ModelSpec(
        id="anthropic/claude-haiku-4.5",
        display_name="Claude Haiku 4.5",
        category="llm",
        default_provider="openrouter",
        tier="ultra_low",
        capabilities=("lint_repair", "copywriting"),
        cost_per_1m_in=0.80,
        cost_per_1m_out=4.0,
        latency_class="ultra_low",
        escalation_target="anthropic/claude-sonnet-4.5",
    ),
    "openai/gpt-4.1-mini": ModelSpec(
        id="openai/gpt-4.1-mini",
        display_name="GPT-4.1 Mini",
        category="llm",
        default_provider="openrouter",
        tier="ultra_low",
        capabilities=("json_extraction", "vision", "structured_output"),
        cost_per_1m_in=0.40,
        cost_per_1m_out=1.60,
        latency_class="ultra_low",
        escalation_target="openai/gpt-5",
    ),
    "qwen/qwen3-coder": ModelSpec(
        id="qwen/qwen3-coder",
        display_name="Qwen 3 Coder",
        category="llm",
        default_provider="openrouter",
        tier="low",
        capabilities=("coding",),
        cost_per_1m_in=0.20,
        cost_per_1m_out=0.60,
        latency_class="low",
        escalation_target="deepseek/deepseek-chat-v3.2",
    ),
    "openrouter/free": ModelSpec(
        id="openrouter/free",
        display_name="OpenRouter Free Router",
        category="llm",
        default_provider="openrouter",
        tier="free",
        capabilities=("coding", "storyboarding", "lint_repair"),
        cost_per_1m_in=0.0,
        cost_per_1m_out=0.0,
        latency_class="low",
        escalation_target="deepseek/deepseek-chat-v3.2",
    ),
    # --- Decision Models ---
    "gemini-decision-1": ModelSpec(
        id="gemini-decision-1",
        display_name="Gemini Decision 1",
        category="decision",
        default_provider="google",
        tier="ultra_low",
        capabilities=("routing", "visual_qa"),
        cost_per_1m_in=0.10,
        cost_per_1m_out=0.0,
        latency_class="ultra_low",
    ),
    "gpt-6-luna": ModelSpec(
        id="gpt-6-luna",
        display_name="OpenAI GPT-6 Luna Decisions",
        category="decision",
        default_provider="openai",
        tier="ultra_low",
        capabilities=("routing", "visual_qa"),
        cost_per_1m_in=0.12,
        cost_per_1m_out=0.0,
        latency_class="ultra_low",
    ),
    # --- Top 10 Image Gen & Background Removal Models ---
    "fal-ai/flux-pro/kontext": ModelSpec(
        id="fal-ai/flux-pro/kontext",
        display_name="FLUX Kontext Pro",
        category="image",
        default_provider="fal",
        tier="mid_high",
        capabilities=("image_staging", "product_consistency"),
        unit_cost_usd=0.04,
        latency_class="low",
    ),
    "black-forest-labs/FLUX.1-schnell": ModelSpec(
        id="black-forest-labs/FLUX.1-schnell",
        display_name="FLUX Schnell",
        category="image",
        default_provider="huggingface",
        tier="free_low",
        capabilities=("image_gen", "backdrop"),
        unit_cost_usd=0.003,
        latency_class="ultra_low",
    ),
    "imagen-4.0-generate-001": ModelSpec(
        id="imagen-4.0-generate-001",
        display_name="Google Imagen 4",
        category="image",
        default_provider="google",
        tier="mid_high",
        capabilities=("image_gen", "hero_shots"),
        unit_cost_usd=0.04,
        latency_class="low",
    ),
    "gpt-image-1": ModelSpec(
        id="gpt-image-1",
        display_name="OpenAI GPT Image 1",
        category="image",
        default_provider="openai",
        tier="mid",
        capabilities=("image_gen", "text_in_image"),
        unit_cost_usd=0.04,
        latency_class="medium",
    ),
    "fal-ai/bytedance/seedream/v3": ModelSpec(
        id="fal-ai/bytedance/seedream/v3",
        display_name="Seedream v3",
        category="image",
        default_provider="fal",
        tier="mid",
        capabilities=("image_gen", "commercial_lighting"),
        unit_cost_usd=0.03,
        latency_class="low",
    ),
    "fal-ai/ideogram/v3": ModelSpec(
        id="fal-ai/ideogram/v3",
        display_name="Ideogram v3",
        category="image",
        default_provider="fal",
        tier="mid",
        capabilities=("image_gen", "typography"),
        unit_cost_usd=0.05,
        latency_class="low",
    ),
    "fal-ai/recraft-v3": ModelSpec(
        id="fal-ai/recraft-v3",
        display_name="Recraft V3",
        category="image",
        default_provider="fal",
        tier="mid",
        capabilities=("vector_svg", "brand_illustration"),
        unit_cost_usd=0.04,
        latency_class="low",
    ),
    "fal-ai/birefnet": ModelSpec(
        id="fal-ai/birefnet",
        display_name="BiRefNet Cutout",
        category="image",
        default_provider="fal",
        tier="ultra_low",
        capabilities=("bg_removal",),
        unit_cost_usd=0.002,
        latency_class="ultra_low",
    ),
    "briaai/RMBG-2.0": ModelSpec(
        id="briaai/RMBG-2.0",
        display_name="RMBG-2.0 Cutout",
        category="image",
        default_provider="huggingface",
        tier="free_low",
        capabilities=("bg_removal",),
        unit_cost_usd=0.0,
        latency_class="low",
    ),
    "fal-ai/aura-sr": ModelSpec(
        id="fal-ai/aura-sr",
        display_name="AuraSR Upscaler",
        category="image",
        default_provider="fal",
        tier="ultra_low",
        capabilities=("upscale",),
        unit_cost_usd=0.005,
        latency_class="low",
    ),
    # --- Top 10 Video Generation Models (Optional Hero B-Roll) ---
    "veo-3.1-generate-preview": ModelSpec(
        id="veo-3.1-generate-preview",
        display_name="Google Veo 3.1",
        category="video",
        default_provider="google",
        tier="flagship",
        capabilities=("video_broll", "native_audio"),
        unit_cost_usd=0.35,
        latency_class="high",
    ),
    "fal-ai/bytedance/seedance/v1/pro": ModelSpec(
        id="fal-ai/bytedance/seedance/v1/pro",
        display_name="Seedance Pro",
        category="video",
        default_provider="fal",
        tier="mid_high",
        capabilities=("video_broll", "product_consistency"),
        unit_cost_usd=0.25,
        latency_class="medium",
    ),
    "fal-ai/kling-video/v2/master/image-to-video": ModelSpec(
        id="fal-ai/kling-video/v2/master/image-to-video",
        display_name="Kling Pro I2V",
        category="video",
        default_provider="fal",
        tier="mid_high",
        capabilities=("video_broll", "image_to_video"),
        unit_cost_usd=0.28,
        latency_class="high",
    ),
    "Wan-AI/Wan2.1-T2V-14B": ModelSpec(
        id="Wan-AI/Wan2.1-T2V-14B",
        display_name="Wan 2.1 Open-Weight",
        category="video",
        default_provider="huggingface",
        tier="low",
        capabilities=("video_broll",),
        unit_cost_usd=0.08,
        latency_class="medium",
    ),
    "fal-ai/minimax/hailuo-02/standard": ModelSpec(
        id="fal-ai/minimax/hailuo-02/standard",
        display_name="MiniMax Hailuo",
        category="video",
        default_provider="fal",
        tier="mid",
        capabilities=("video_broll",),
        unit_cost_usd=0.18,
        latency_class="medium",
    ),
    "heygen-video-1": ModelSpec(
        id="heygen-video-1",
        display_name="HeyGen Video 1",
        category="video",
        default_provider="heygen",
        tier="mid_high",
        capabilities=("video_broll", "presenter"),
        unit_cost_usd=0.30,
        latency_class="high",
    ),
    "gen4_turbo": ModelSpec(
        id="gen4_turbo",
        display_name="Runway Gen-4 Turbo",
        category="video",
        default_provider="runway",
        tier="mid_high",
        capabilities=("video_broll", "camera_control"),
        unit_cost_usd=0.25,
        latency_class="medium",
    ),
    "Lightricks/LTX-Video": ModelSpec(
        id="Lightricks/LTX-Video",
        display_name="LTX-Video",
        category="video",
        default_provider="huggingface",
        tier="ultra_low",
        capabilities=("video_broll", "draft"),
        unit_cost_usd=0.04,
        latency_class="low",
    ),
    "fal-ai/luma-dream-machine/ray-2": ModelSpec(
        id="fal-ai/luma-dream-machine/ray-2",
        display_name="Luma Ray 2",
        category="video",
        default_provider="fal",
        tier="mid",
        capabilities=("video_broll", "keyframe_transition"),
        unit_cost_usd=0.20,
        latency_class="medium",
    ),
    "fal-ai/pika/v2.2/image-to-video": ModelSpec(
        id="fal-ai/pika/v2.2/image-to-video",
        display_name="Pika 2.2",
        category="video",
        default_provider="fal",
        tier="mid",
        capabilities=("video_broll", "vfx"),
        unit_cost_usd=0.15,
        latency_class="medium",
    ),
    # --- Audio / Voiceover ---
    "hexgrad/Kokoro-82M": ModelSpec(
        id="hexgrad/Kokoro-82M",
        display_name="Kokoro-82M TTS",
        category="audio",
        default_provider="kokoro",
        tier="free",
        capabilities=("tts",),
        unit_cost_usd=0.0,
        latency_class="ultra_low",
    ),
    "gpt-4o-mini-tts": ModelSpec(
        id="gpt-4o-mini-tts",
        display_name="OpenAI GPT-4o Mini TTS",
        category="audio",
        default_provider="openai",
        tier="low",
        capabilities=("tts",),
        unit_cost_usd=0.015,
        latency_class="ultra_low",
    ),
    "eleven_multilingual_v2": ModelSpec(
        id="eleven_multilingual_v2",
        display_name="ElevenLabs Multilingual v2",
        category="audio",
        default_provider="elevenlabs",
        tier="mid_high",
        capabilities=("tts",),
        unit_cost_usd=0.03,
        latency_class="low",
    ),
}


def get_model_spec(model_id: str) -> ModelSpec | None:
    return CATALOG.get(model_id)


def get_next_escalation_model(model_id: str) -> str:
    spec = CATALOG.get(model_id)
    if spec and spec.escalation_target:
        return spec.escalation_target
    if model_id != "anthropic/claude-sonnet-4.5":
        return "anthropic/claude-sonnet-4.5"
    return "anthropic/claude-opus-4.6"


def list_catalog(category: ModelCategory | None = None) -> list[dict]:
    items = CATALOG.values()
    if category:
        items = [m for m in items if m.category == category]
    return [
        {
            "id": m.id,
            "display_name": m.display_name,
            "category": m.category,
            "default_provider": m.default_provider,
            "tier": m.tier,
            "capabilities": list(m.capabilities),
            "cost_per_1m_in": m.cost_per_1m_in,
            "cost_per_1m_out": m.cost_per_1m_out,
            "unit_cost_usd": m.unit_cost_usd,
            "latency_class": m.latency_class,
            "escalation_target": m.escalation_target,
        }
        for m in items
    ]


def estimate_llm_cost_usd(model_id: str, input_tokens: int, output_tokens: int) -> float:
    spec = CATALOG.get(model_id)
    if not spec:
        return 0.0
    cost = (input_tokens / 1_000_000.0) * spec.cost_per_1m_in + (
        output_tokens / 1_000_000.0
    ) * spec.cost_per_1m_out
    return round(cost, 6)
