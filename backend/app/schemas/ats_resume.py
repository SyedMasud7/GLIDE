"""ATS resume draft and export schemas."""

from __future__ import annotations

import re
from typing import Annotated, Literal
from uuid import UUID

from pydantic import AfterValidator, BaseModel, ConfigDict, Field

MAX_ENTRIES = 60
MAX_LINES = 60
MAX_SHORT_TEXT = 300
MAX_LONG_TEXT = 2000

ExportFormat = Literal["docx", "pdf"]
ContentSource = Literal["resume", "profile", "resume_and_profile"]

# Control characters are invalid in the XML inside a DOCX file.
_CONTROL_CHARACTERS = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\ufffe\uffff\ud800-\udfff]")


def _single_line(value: str) -> str:
    return " ".join(_CONTROL_CHARACTERS.sub("", value).split())


ShortText = Annotated[str, Field(max_length=MAX_SHORT_TEXT), AfterValidator(_single_line)]
LongText = Annotated[str, Field(max_length=MAX_LONG_TEXT), AfterValidator(_single_line)]


class _AtsModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True)


class AtsContact(_AtsModel):
    name: ShortText = ""
    headline: ShortText = ""
    email: ShortText = ""
    phone: ShortText = ""
    location: ShortText = ""
    links: list[ShortText] = Field(default_factory=list, max_length=10)


class AtsEntry(_AtsModel):
    """One job, degree, project, certificate or achievement."""

    heading: ShortText = ""
    details: ShortText = ""
    bullets: list[LongText] = Field(default_factory=list, max_length=MAX_LINES)


class AtsResume(_AtsModel):
    contact: AtsContact = Field(default_factory=AtsContact)
    summary: LongText = ""
    skills: list[LongText] = Field(default_factory=list, max_length=MAX_LINES)
    experience: list[AtsEntry] = Field(default_factory=list, max_length=MAX_ENTRIES)
    internships: list[AtsEntry] = Field(default_factory=list, max_length=MAX_ENTRIES)
    projects: list[AtsEntry] = Field(default_factory=list, max_length=MAX_ENTRIES)
    education: list[AtsEntry] = Field(default_factory=list, max_length=MAX_ENTRIES)
    certifications: list[AtsEntry] = Field(default_factory=list, max_length=MAX_ENTRIES)
    achievements: list[AtsEntry] = Field(default_factory=list, max_length=MAX_ENTRIES)


class AtsMissingItem(_AtsModel):
    section: str
    message: str


class AtsKeywordCoverage(_AtsModel):
    """Target-career skills found, or not found, in the uploaded resume."""

    target_career: str | None = Field(default=None, alias="targetCareer")
    found: list[str] = Field(default_factory=list)
    not_found: list[str] = Field(default_factory=list, alias="notFound")


class AtsDraftResponse(_AtsModel):
    resume_id: UUID = Field(alias="resumeId")
    file_name: str = Field(alias="fileName")
    resume: AtsResume
    sources: dict[str, ContentSource]
    strengths: list[str]
    missing: list[AtsMissingItem]
    keywords: AtsKeywordCoverage
    unplaced: list[str]
