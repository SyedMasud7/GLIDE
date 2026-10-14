"""Resume upload orchestration and ownership-scoped reads."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from fastapi import UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.individual import IndividualProfile
from app.models.resume import Resume, ResumeAnalysis
from app.services.resume.parser import ResumeExtractionError, extract_resume_text
from app.services.resume.storage import LocalResumeStorage


def upload_resume(db: Session, profile: IndividualProfile, upload: UploadFile) -> Resume:
    """Validate, persist, and synchronously text-extract one resume."""

    storage = LocalResumeStorage()
    stored = storage.store(upload, profile.id)
    duplicate = db.scalar(
        select(Resume).where(
            Resume.profile_id == profile.id,
            Resume.content_hash == stored.content_hash,
        )
    )
    if duplicate is not None:
        storage.remove(stored.storage_key)
        return duplicate

    resume = Resume(
        profile_id=profile.id,
        file_name=stored.file_name,
        storage_key=stored.storage_key,
        content_hash=stored.content_hash,
        content_type=stored.content_type,
        file_size_bytes=stored.size,
        status="processing",
    )
    resume.analysis = ResumeAnalysis(status="processing", provider="basic-parser")
    db.add(resume)
    try:
        db.flush()
        text, sections = extract_resume_text(stored.path, stored.extension)
        analysis = resume.analysis
        if analysis is None:
            raise RuntimeError("Resume analysis was not initialized")
        analysis.status = "completed"
        analysis.extracted_text = text
        analysis.sections = sections
        analysis.extracted_data = {
            "characterCount": len(text),
            "sectionNames": sorted(sections),
            "parser": "basic-parser",
        }
        resume.status = "completed"
        resume.processed_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(resume)
        return resume
    except ResumeExtractionError as exc:
        analysis = resume.analysis
        if analysis is not None:
            analysis.status = "failed"
            analysis.error_message = str(exc)
        resume.status = "failed"
        resume.processed_at = datetime.now(timezone.utc)
        db.commit()
        raise
    except Exception:
        db.rollback()
        storage.remove(stored.storage_key)
        raise


def get_resume_for_profile(db: Session, profile_id: UUID, resume_id: UUID) -> Resume | None:
    return db.scalar(select(Resume).where(Resume.id == resume_id, Resume.profile_id == profile_id))


def list_resumes_for_profile(db: Session, profile_id: UUID) -> list[Resume]:
    return list(
        db.scalars(
            select(Resume).where(Resume.profile_id == profile_id).order_by(Resume.uploaded_at.desc())
        )
    )
