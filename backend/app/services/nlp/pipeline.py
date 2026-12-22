"""Career-agnostic orchestration for structured resume extraction."""

from __future__ import annotations

from dataclasses import dataclass

import spacy

from app.services.nlp.education_extractor import EducationRecord, extract_education
from app.services.nlp.experience_extractor import ExperienceRecord, extract_experience
from app.services.nlp.normalizer import clean_resume_text, mostly_latin
from app.services.nlp.skill_extractor import ExtractedSkill, extract_skills

PIPELINE_VERSION = "nlp-skill-extraction-v1"
# Description given to profile records that were read from a resume, not typed by a person.
EXTRACTED_RECORD_NOTE = "source=resume:nlp"


@dataclass(frozen=True)
class ExtractionResult:
    skills: list[ExtractedSkill]
    education: list[EducationRecord]
    experience: list[ExperienceRecord]
    summary: dict[str, object]


def _sections_from_text(text: str) -> dict[str, str]:
    headings = {
        "education",
        "experience",
        "work experience",
        "skills",
        "certifications",
        "projects",
        "summary",
        "profile",
    }
    sections: dict[str, list[str]] = {"general": []}
    current = "general"
    for line in text.splitlines():
        normalized = " ".join(line.casefold().strip(" :").split())
        if normalized in headings:
            current = "experience" if normalized == "work experience" else normalized
            sections.setdefault(current, [])
        else:
            sections.setdefault(current, []).append(line)
    return {key: "\n".join(value).strip() for key, value in sections.items() if "\n".join(value).strip()}


def analyze_resume_text(text: str, sections: dict[str, str] | None = None) -> ExtractionResult:
    cleaned = clean_resume_text(text)
    if not cleaned:
        return ExtractionResult(
            [], [], [], {"characterCount": 0, "supportedLanguage": False, "truncated": False}
        )
    if not mostly_latin(cleaned):
        return ExtractionResult(
            [],
            [],
            [],
            {
                "characterCount": len(cleaned),
                "supportedLanguage": False,
                "truncated": len(text) > len(cleaned),
            },
        )
    # A blank English pipeline supplies tokenization/PhraseMatcher without requiring a model download.
    nlp = spacy.blank("en")
    doc = nlp(cleaned)
    derived_sections = sections or _sections_from_text(cleaned)
    skills = extract_skills(doc.text, derived_sections)
    education = extract_education(doc.text, derived_sections)
    experience = extract_experience(doc.text, derived_sections)
    return ExtractionResult(
        skills,
        education,
        experience,
        {
            "characterCount": len(cleaned),
            "supportedLanguage": True,
            "truncated": len(text) > len(cleaned),
            "pipelineVersion": PIPELINE_VERSION,
        },
    )
