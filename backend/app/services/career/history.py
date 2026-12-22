"""Readiness over time, recorded from the person's own profile."""

from __future__ import annotations

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.analytics import CareerReadinessSnapshot
from app.models.career import Career
from app.services.career.engine import (
    ProfileEvidence,
    calculate_readiness,
    evaluate_career,
    get_career,
    load_profile_evidence,
)

MODEL_VERSION = "readiness-2026-12"
MAX_POINTS = 200


def record_progress(db: Session, account_id: UUID) -> None:
    """Record the score for the main target career, before and after a change to the skills."""

    # Read the skills again: this session may still hold them as they were before the change.
    db.expire_all()
    evidence = load_profile_evidence(db, account_id)
    career = (
        get_career(db, evidence.target_career_ids[0]) if evidence and evidence.target_career_ids else None
    )
    if evidence is not None and career is not None:
        record_readiness(db, evidence, career, calculate_readiness(evidence, career)[0])


def record_readiness(db: Session, evidence: ProfileEvidence, career: Career, score: float) -> None:
    """Add a point when the readiness or skill level for the main target career has changed.

    The skill level covers every skill the career uses; required ones count more.
    """

    if not evidence.target_career_ids or evidence.target_career_ids[0] != career.id:
        return
    latest = db.scalar(
        select(CareerReadinessSnapshot)
        .where(
            CareerReadinessSnapshot.profile_id == evidence.profile.id,
            CareerReadinessSnapshot.career_id == career.id,
        )
        .order_by(CareerReadinessSnapshot.captured_at.desc())
        .limit(1)
    )
    skill_level = evaluate_career(evidence, career).components["skill"]
    values = (round(score, 2), round(skill_level, 2))
    if latest is not None and (float(latest.overall_score or 0), float(latest.skill_level or 0)) == values:
        return
    db.add(
        CareerReadinessSnapshot(
            profile_id=evidence.profile.id,
            career_id=career.id,
            overall_score=values[0],
            skill_level=values[1],
            model_version=MODEL_VERSION,
        )
    )
    db.commit()


def readiness_history(db: Session, evidence: ProfileEvidence) -> list[CareerReadinessSnapshot]:
    """Points for the main target career, oldest first."""

    if not evidence.target_career_ids:
        return []
    newest = db.scalars(
        select(CareerReadinessSnapshot)
        .where(
            CareerReadinessSnapshot.profile_id == evidence.profile.id,
            CareerReadinessSnapshot.career_id == evidence.target_career_ids[0],
        )
        .order_by(CareerReadinessSnapshot.captured_at.desc())
        .limit(MAX_POINTS)
    )
    return list(newest)[::-1]
