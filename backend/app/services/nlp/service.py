"""Persistence service for owned, repeatable resume NLP analysis."""

from __future__ import annotations

from datetime import date
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.individual import Education, Experience, IndividualProfile, IndividualSkill, Skill
from app.models.resume import Resume
from app.services.nlp.normalizer import normalized_key
from app.services.nlp.pipeline import (
    EXTRACTED_RECORD_NOTE,
    PIPELINE_VERSION,
    ExtractionResult,
    analyze_resume_text,
)
from app.services.nlp.skill_extractor import skill_slug


class NLPAnalysisError(ValueError):
    """A safe, user-facing NLP analysis failure."""


def _result_payload(result: ExtractionResult) -> dict:
    return {
        "skills": [
            {
                "canonicalSkill": item.canonical,
                "category": item.category,
                "confidence": item.confidence,
                "evidence": item.evidence[:500],
            }
            for item in result.skills
        ],
        "education": [item.as_dict() for item in result.education],
        "experience": [item.as_dict() for item in result.experience],
        "summary": result.summary,
    }


def _get_owned_resume(db: Session, profile_id: UUID, resume_id: UUID) -> Resume | None:
    return db.scalar(
        select(Resume)
        .options(selectinload(Resume.analysis))
        .where(Resume.id == resume_id, Resume.profile_id == profile_id)
    )


def _find_or_create_skill(db: Session, canonical: str, category: str) -> Skill:
    skill = db.scalar(select(Skill).where(func.lower(Skill.name) == canonical.casefold()))
    if skill is None:
        skill = Skill(name=canonical, slug=skill_slug(canonical), category=category)
        db.add(skill)
        db.flush()
    elif skill.category == "Other":
        skill.category = category
    return skill


def _persist_skills(db: Session, profile_id: UUID, result: ExtractionResult) -> None:
    for extracted in result.skills:
        skill = _find_or_create_skill(db, extracted.canonical, extracted.category)
        association = db.scalar(
            select(IndividualSkill).where(
                IndividualSkill.profile_id == profile_id,
                IndividualSkill.skill_id == skill.id,
            )
        )
        if association is None:
            association = IndividualSkill(profile_id=profile_id, skill_id=skill.id)
            db.add(association)
        association.source = "resume:nlp"
        association.confidence = extracted.confidence
        association.evidence = extracted.evidence[:500]


def _persist_education(db: Session, profile_id: UUID, result: ExtractionResult) -> None:
    existing = list(db.scalars(select(Education).where(Education.profile_id == profile_id)))
    for item in result.education:
        if not item.institution:
            continue
        duplicate = next(
            (
                row
                for row in existing
                if normalized_key(row.institution) == normalized_key(item.institution)
                and normalized_key(row.degree or "") == normalized_key(item.degree or "")
                and normalized_key(row.field_of_study or "") == normalized_key(item.field or "")
            ),
            None,
        )
        if duplicate is None:
            duplicate = Education(
                profile_id=profile_id,
                institution=item.institution,
                degree=item.degree,
                field_of_study=item.field,
                end_date=date(item.graduation_year, 12, 31) if item.graduation_year else None,
                description=EXTRACTED_RECORD_NOTE,
            )
            db.add(duplicate)
            existing.append(duplicate)


def _persist_experience(db: Session, profile_id: UUID, result: ExtractionResult) -> None:
    existing = list(db.scalars(select(Experience).where(Experience.profile_id == profile_id)))
    for item in result.experience:
        if not item.title or not item.organisation:
            continue
        duplicate = next(
            (
                row
                for row in existing
                if normalized_key(row.title) == normalized_key(item.title)
                and normalized_key(row.company_name) == normalized_key(item.organisation)
            ),
            None,
        )
        if duplicate is None:
            duplicate = Experience(
                profile_id=profile_id,
                company_name=item.organisation,
                title=item.title,
                description=EXTRACTED_RECORD_NOTE,
            )
            db.add(duplicate)
            existing.append(duplicate)


def analyze_resume(db: Session, profile: IndividualProfile, resume_id: UUID) -> Resume:
    """Analyze one owned resume and persist canonical skills/evidence."""

    resume = _get_owned_resume(db, profile.id, resume_id)
    if resume is None:
        raise LookupError("Resume not found")
    analysis = resume.analysis
    if analysis is None:
        raise NLPAnalysisError("Resume analysis record is unavailable")
    if not analysis.extracted_text or not analysis.extracted_text.strip():
        analysis.status = "failed"
        analysis.model_version = PIPELINE_VERSION
        analysis.error_message = "Resume has no extractable text"
        db.commit()
        raise NLPAnalysisError("Resume has no extractable text")

    try:
        analysis.status = "processing"
        analysis.model_version = PIPELINE_VERSION
        analysis.provider = "spacy-taxonomy"
        db.flush()
        result = analyze_resume_text(analysis.extracted_text, analysis.sections or {})
        _persist_skills(db, profile.id, result)
        _persist_education(db, profile.id, result)
        _persist_experience(db, profile.id, result)
        payload = _result_payload(result)
        analysis.extracted_data = payload
        analysis.status = "completed"
        analysis.error_message = None
        resume.status = "analyzed"
        db.commit()
        db.refresh(resume)
        return resume
    except (NLPAnalysisError, LookupError):
        raise
    except Exception as exc:
        db.rollback()
        failed = _get_owned_resume(db, profile.id, resume_id)
        if failed is not None and failed.analysis is not None:
            failed.analysis.status = "failed"
            failed.analysis.model_version = PIPELINE_VERSION
            failed.analysis.error_message = "Resume NLP analysis failed"
            db.commit()
        raise NLPAnalysisError("Resume NLP analysis failed") from exc


def get_resume_analysis(db: Session, profile: IndividualProfile, resume_id: UUID) -> Resume:
    resume = _get_owned_resume(db, profile.id, resume_id)
    if resume is None:
        raise LookupError("Resume not found")
    return resume
