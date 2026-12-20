import re

_INJECTION_PATTERNS = [
    re.compile(r"(?i)ignore\s+(all\s+)?(previous|prior|above)\s+instructions?"),
    re.compile(r"(?i)disregard\s+(all\s+)?(previous|prior|system)\s+instructions?"),
    re.compile(r"(?i)<\s*/?\s*(system|assistant|developer|tool_call)\s*>"),
    re.compile(r"(?i)\b(system\s+prompt|jailbreak|override\s+rules)\b"),
]


def sanitize_untrusted_web_text(text: str, *, max_length: int = 2000) -> str:
    """Strip common prompt-injection markers from third-party scraped website text."""
    cleaned = text or ""
    for pattern in _INJECTION_PATTERNS:
        cleaned = pattern.sub("[filtered]", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned[:max_length]
