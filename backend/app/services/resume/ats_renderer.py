"""Render an ATS resume as DOCX or PDF bytes.

Both formats share one flat list of blocks: a single column, standard headings
and real text. There are no tables, text boxes, images, headers or footers.
"""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Iterator
from dataclasses import dataclass
from io import BytesIO
from typing import Literal
from xml.sax.saxutils import escape

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.shared import Pt, RGBColor
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph, SimpleDocTemplate

from app.schemas.ats_resume import AtsResume, ExportFormat

MEDIA_TYPES: dict[ExportFormat, str] = {
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "pdf": "application/pdf",
}
SECTION_TITLES = (
    ("experience", "Work Experience"),
    ("internships", "Internships"),
    ("projects", "Projects"),
    ("education", "Education"),
    ("certifications", "Certifications"),
    ("achievements", "Achievements"),
)
MARGIN_POINTS = 50
DOCX_FONT = "Arial"

BlockKind = Literal["name", "contact", "section", "entry", "details", "text", "bullet"]


class AtsExportError(ValueError):
    """The resume cannot be exported as requested; the message is safe to show."""


@dataclass(frozen=True)
class Block:
    kind: BlockKind
    text: str


def _blocks(resume: AtsResume) -> Iterator[Block]:
    """Yield the document in reading order, skipping empty sections."""

    contact = resume.contact
    yield Block("name", contact.name)
    if contact.headline:
        yield Block("contact", contact.headline)
    for line in ((contact.email, contact.phone, contact.location), contact.links):
        text = " | ".join(filter(None, line))
        if text:
            yield Block("contact", text)
    if resume.summary:
        yield Block("section", "Professional Summary")
        yield Block("text", resume.summary)
    skills = [line for line in resume.skills if line]
    if skills:
        yield Block("section", "Technical Skills")
        yield from (Block("text", line) for line in skills)
    for name, title in SECTION_TITLES:
        entries = [
            item for item in getattr(resume, name) if item.heading or item.details or any(item.bullets)
        ]
        if not entries:
            continue
        yield Block("section", title)
        for item in entries:
            if item.heading:
                yield Block("entry", item.heading)
            if item.details:
                yield Block("details", item.details)
            yield from (Block("bullet", bullet) for bullet in item.bullets if bullet)


def _render_docx(blocks: list[Block], title: str, author: str) -> bytes:
    document = Document()
    document.core_properties.title = title
    document.core_properties.author = author
    document.core_properties.comments = ""
    section = document.sections[0]
    for side in ("left_margin", "right_margin", "top_margin", "bottom_margin"):
        setattr(section, side, Pt(MARGIN_POINTS))

    styles = {"section": "Heading 1", "entry": "Heading 2", "bullet": "List Bullet"}
    sizes = {"Normal": 10.5, "Heading 1": 12.5, "Heading 2": 10.5, "List Bullet": 10.5}
    for style_name, size in sizes.items():
        style = document.styles[style_name]
        style.font.name = DOCX_FONT
        # Heading styles otherwise keep the theme font for East Asian text.
        fonts = style.element.get_or_add_rPr().get_or_add_rFonts()
        for attribute in list(fonts.attrib):
            if attribute.endswith("Theme"):
                del fonts.attrib[attribute]
        fonts.set(qn("w:eastAsia"), DOCX_FONT)
        style.font.size = Pt(size)
        style.font.color.rgb = RGBColor(0, 0, 0)
        style.paragraph_format.space_before = Pt(10 if style_name == "Heading 1" else 0)
        style.paragraph_format.space_after = Pt(2)

    for block in blocks:
        paragraph = document.add_paragraph(style=styles.get(block.kind, "Normal"))
        run = paragraph.add_run(block.text)
        if block.kind in ("name", "contact"):
            paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        if block.kind == "name":
            run.bold = True
            run.font.size = Pt(18)
        elif block.kind == "entry":
            paragraph.paragraph_format.space_before = Pt(5)
    output = BytesIO()
    document.save(output)
    return output.getvalue()


_PDF_SUBSTITUTIONS = str.maketrans(
    {
        "₹": "INR ",
        "→": "->",
        "←": "<-",
        "≥": ">=",
        "≤": "<=",
        "−": "-",
        "‑": "-",
        "●": "•",
        "▪": "•",
        "✓": "-",
    }
)


def _pdf_text(text: str) -> str:
    """Limit text to characters that the standard PDF fonts can display."""

    normalized = unicodedata.normalize("NFC", text).translate(_PDF_SUBSTITUTIONS)
    normalized = re.sub(r"[\u200b-\u200f\u2060\ufeff]", "", normalized)
    unsupported = sorted({char for char in normalized if not _is_supported(char)})
    if unsupported:
        raise AtsExportError(
            f"The PDF format cannot show these characters: {' '.join(unsupported[:10])}. "
            "Download the DOCX version instead, or replace them."
        )
    return normalized


def _is_supported(char: str) -> bool:
    try:
        char.encode("cp1252")
    except UnicodeEncodeError:
        return False
    return True


def _render_pdf(blocks: list[Block], title: str, author: str) -> bytes:
    body = ParagraphStyle("text", fontName="Helvetica", fontSize=10, leading=13.5, spaceAfter=2)
    bold = "Helvetica-Bold"
    styles = {
        "text": body,
        "details": body,
        "name": ParagraphStyle("name", body, fontName=bold, fontSize=18, leading=23, alignment=TA_CENTER),
        "contact": ParagraphStyle("contact", body, alignment=TA_CENTER),
        "section": ParagraphStyle(
            "section", body, fontName=bold, fontSize=12, leading=15, spaceBefore=10, keepWithNext=1
        ),
        "entry": ParagraphStyle("entry", body, fontName=bold, spaceBefore=4, keepWithNext=1),
        "bullet": ParagraphStyle("bullet", body, leftIndent=14, bulletIndent=3),
    }
    story = [
        Paragraph(
            escape(_pdf_text(block.text)),
            styles[block.kind],
            bulletText="•" if block.kind == "bullet" else None,
        )
        for block in blocks
    ]
    output = BytesIO()
    margins = dict.fromkeys(("leftMargin", "rightMargin", "topMargin", "bottomMargin"), MARGIN_POINTS)
    SimpleDocTemplate(output, pagesize=A4, title=title, author=author, **margins).build(story)
    return output.getvalue()


def render_ats_resume(resume: AtsResume, export_format: ExportFormat) -> bytes:
    """Return the finished file; nothing is written to disk or the database."""

    if not resume.contact.name:
        raise AtsExportError("Add your name before downloading the resume.")
    blocks = list(_blocks(resume))
    if all(block.kind in ("name", "contact") for block in blocks):
        raise AtsExportError("Add at least one section before downloading the resume.")
    title = f"{resume.contact.name} - Resume"
    return (_render_docx if export_format == "docx" else _render_pdf)(blocks, title, resume.contact.name)


def export_file_name(resume: AtsResume, export_format: ExportFormat) -> str:
    ascii_name = unicodedata.normalize("NFKD", resume.contact.name).encode("ascii", "ignore").decode()
    stem = re.sub(r"[^A-Za-z0-9]+", "_", ascii_name).strip("_") or "GLIDE"
    return f"{stem[:80]}_Resume.{export_format}"
