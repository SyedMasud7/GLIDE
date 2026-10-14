"""Conservative normalization helpers shared by NLP extractors."""

from __future__ import annotations

import re
import unicodedata


def clean_resume_text(text: str, *, max_characters: int = 120_000) -> str:
    """Remove unsafe control characters and bound work for the local pipeline."""

    normalized = unicodedata.normalize("NFKC", text or "")
    normalized = normalized.replace("\x00", "").replace("\r\n", "\n").replace("\r", "\n")
    normalized = "\n".join(re.sub(r"[ \t]+", " ", line).strip() for line in normalized.split("\n"))
    return normalized[:max_characters].strip()


def matching_text(text: str) -> str:
    """Make punctuation variants such as ``machine-learning`` match safely."""

    return re.sub(r"[-_/]+", " ", text.casefold())


def normalized_key(value: str) -> str:
    """Return a stable comparison key without collapsing unrelated words."""

    return re.sub(r"[^a-z0-9+#.]+", " ", value.casefold()).strip()


SKILL_ALIASES: dict[str, str] = {
    "ai": "artificial intelligence",
    "artificial intelligence": "artificial intelligence",
    "ml": "machine learning",
    "machine learning": "machine learning",
    "genai": "generative ai",
    "generative ai": "generative ai",
    "llm": "llms",
    "llms": "llms",
    "natural language processing": "nlp",
    "nlp": "nlp",
}


def skill_key(value: str) -> str:
    """Return a comparison key that recognizes reviewed skill equivalents."""

    key = normalized_key(value)
    return SKILL_ALIASES.get(key, key)


def slugify(value: str) -> str:
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", value.casefold())).strip("-")


def mostly_latin(text: str) -> bool:
    letters = [char for char in text if char.isalpha()]
    if not letters:
        return False
    return sum(char.isascii() for char in letters) / len(letters) >= 0.65
