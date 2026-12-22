"""Small, deterministic text extraction helpers for uploaded resumes."""

from __future__ import annotations

import re
from pathlib import Path

from docx import Document
from docx.text.paragraph import Paragraph
from pypdf import PdfReader

from app.services.resume.sections import match_heading

BULLET = "•"
# Bullet shapes, including the codes that Symbol and Wingdings bullets have in a PDF.
_BULLET_RE = re.compile(r"^[•●◦▪‣∙■□➢➤✓\x7f\uf0a7\uf0b7\uf0d8]\s*")
# A tab between words usually separates a role, an organisation and dates.
_COLUMN_RE = re.compile(r"(?<=[\w)]) *\t[ \t]*(?=\S)")


class ResumeExtractionError(ValueError):
    """Raised when a supported resume cannot be read as text."""


def normalize_text(raw_text: str) -> str:
    """Normalize extracted text without attempting semantic interpretation."""

    text = raw_text.replace("\x00", "").replace("\r\n", "\n").replace("\r", "\n")
    lines = (_COLUMN_RE.sub(" | ", line.strip()) for line in text.split("\n"))
    lines = (re.sub(r"[ \t]+", " ", _BULLET_RE.sub(f"{BULLET} ", line)).strip() for line in lines)
    return "\n".join(line for line in lines if line)


def detect_sections(text: str) -> dict[str, str]:
    """Group simple, explicitly labelled sections for downstream consumers."""

    sections: dict[str, list[str]] = {"general": []}
    current = "general"
    for line in text.splitlines():
        heading = match_heading(line)
        if heading is None:
            sections[current].append(line)
            continue
        current, inline_text = heading
        sections.setdefault(current, [])
        if inline_text:
            sections[current].append(inline_text)
    grouped = {name: "\n".join(lines).strip() for name, lines in sections.items()}
    return {name: content for name, content in grouped.items() if content}


def _extract_pdf(path: Path) -> str:
    try:
        reader = PdfReader(str(path))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    except Exception as exc:  # parser libraries expose several exception types
        raise ResumeExtractionError("The PDF could not be read") from exc


def _is_list_item(paragraph: Paragraph) -> bool:
    style_name = (paragraph.style.name or "") if paragraph.style is not None else ""
    properties = paragraph._p.pPr
    return style_name.startswith("List") or (properties is not None and properties.numPr is not None)


def _docx_paragraph_text(paragraph: Paragraph) -> str:
    """Keep the bullet that Word stores as formatting rather than as text."""

    text = paragraph.text.strip()
    return f"{BULLET} {text}" if text and _is_list_item(paragraph) else text


def _extract_docx(path: Path) -> str:
    try:
        lines: list[str] = []
        for block in Document(str(path)).iter_inner_content():
            if isinstance(block, Paragraph):
                lines.append(_docx_paragraph_text(block))
            else:
                lines.extend(" | ".join(cell.text for cell in row.cells) for row in block.rows)
        return "\n".join(lines)
    except Exception as exc:
        raise ResumeExtractionError("The DOCX could not be read") from exc


def extract_resume_text(path: Path, extension: str) -> tuple[str, dict[str, str]]:
    """Extract normalized text and coarse sections from a supported file."""

    raw_text = _extract_pdf(path) if extension == ".pdf" else _extract_docx(path)
    text = normalize_text(raw_text)
    if not text:
        raise ResumeExtractionError("The resume did not contain extractable text")
    return text, detect_sections(text)
