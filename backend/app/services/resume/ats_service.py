"""Ownership-scoped loading of the evidence behind an ATS resume draft."""

from __future__ import annotations

from uuid import UUID

from sqlalchemy.orm import Session

from app.models.individual import IndividualProfile
from app.schemas.ats_resume import AtsDraftResponse
from app.services.nlp.pipeline import analyze_resume_text
from app.services.resume.ats_builder import build_ats_draft, keyword_coverage
from app.services.resume.parser import ResumeExtractionError
from app.services.resume.service import get_resume_for_profile


def _target_requirements(profile: IndividualProfile) -> tuple[str | None, list[str]]:
    active = [target for target in profile.career_targets if target.status == "active"]
    if not active:
        return None, []
    career = min(active, key=lambda target: target.priority).career
    ordered = sorted(career.skill_requirements, key=lambda item: (item.priority or 999, item.skill.name))
    return career.name, [item.skill.name for item in ordered]


def create_ats_draft(db: Session, profile: IndividualProfile, resume_id: UUID) -> AtsDraftResponse:
    """Build a draft for one of the profile's own resumes."""

    resume = get_resume_for_profile(db, profile.id, resume_id)
    if resume is None:
        raise LookupError("Resume not found")
    text = resume.analysis.extracted_text if resume.analysis else None
    if not text:
        raise ResumeExtractionError("This resume has no readable text. Upload a text-based PDF or DOCX.")

    detected_skills = [skill.canonical for skill in analyze_resume_text(text).skills]
    draft = build_ats_draft(text, profile, detected_skills)
    career_name, required_skills = _target_requirements(profile)
    return AtsDraftResponse(
        resume_id=resume.id,
        file_name=resume.file_name,
        resume=draft.resume,
        sources=draft.sources,
        strengths=draft.strengths,
        missing=draft.missing,
        keywords=keyword_coverage(career_name, required_skills, detected_skills),
        unplaced=draft.unplaced,
    )
