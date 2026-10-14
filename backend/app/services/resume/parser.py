"""Small, deterministic text extraction helpers for uploaded resumes."""

from __future__ import annotations

import re
from pathlib import Path

from docx import Document
from pypdf import PdfReader


class ResumeExtractionError(ValueError):
    """Raised when a supported resume cannot be read as text."""


_SECTION_NAMES = {
    "summary": "summary",
    "profile": "summary",
    "objective": "summary",
    "education": "education",
    "experience": "experience",
    "work experience": "experience",
    "employment": "experience",
    "skills": "skills",
    "technical skills": "skills",
    "certifications": "certifications",
    "projects": "projects",
    "achievements": "achievements",
}


def normalize_text(raw_text: str) -> str:
    """Normalize extracted text without attempting semantic interpretation."""

    text = raw_text.replace("\x00", "").replace("\r\n", "\n").replace("\r", "\n")
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in text.split("\n")]
    return "\n".join(line for line in lines if line)


def detect_sections(text: str) -> dict[str, str]:
    """Group simple, explicitly labelled sections for downstream consumers."""

    sections: dict[str, list[str]] = {"general": []}
    current = "general"
    for line in text.splitlines():
        heading = re.sub(r"[^a-z ]", "", line.lower()).strip()
        normalized_heading = re.sub(r"\s+", " ", heading)
        if normalized_heading in _SECTION_NAMES and len(line) <= 80:
            current = _SECTION_NAMES[normalized_heading]
            sections.setdefault(current, [])
            continue
        sections.setdefault(current, []).append(line)
    return {
        name: "\n".join(lines).strip()
        for name, lines in sections.items()
        if "\n".join(lines).strip()
    }


def _extract_pdf(path: Path) -> str:
    try:
        reader = PdfReader(str(path))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    except Exception as exc:  # parser libraries expose several exception types
        raise ResumeExtractionError("The PDF could not be read") from exc


def _extract_docx(path: Path) -> str:
    try:
        document = Document(str(path))
        paragraphs = [paragraph.text for paragraph in document.paragraphs]
        for table in document.tables:
            paragraphs.extend(" | ".join(cell.text for cell in row.cells) for row in table.rows)
        return "\n".join(paragraphs)
    except Exception as exc:
        raise ResumeExtractionError("The DOCX could not be read") from exc


def extract_resume_text(path: Path, extension: str) -> tuple[str, dict[str, str]]:
    """Extract normalized text and coarse sections from a supported file."""

    raw_text = _extract_pdf(path) if extension == ".pdf" else _extract_docx(path)
    text = normalize_text(raw_text)
    if not text:
        raise ResumeExtractionError("The resume did not contain extractable text")
    return text, detect_sections(text)
