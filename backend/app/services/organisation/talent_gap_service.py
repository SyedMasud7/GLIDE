"""Deterministic anonymized talent-gap radar."""

from sqlalchemy.orm import Session

from app.services.organisation.service import (
    OrganisationContext,
    TalentGap,
    coverage_percent,
    load_reference_skills,
    make_talent_gaps,
    metadata,
)


def get_talent_gap_radar(db: Session, context: OrganisationContext, *, limit: int = 10) -> dict:
    skills = load_reference_skills(db, context, limit=max(limit, 15))
    gaps = make_talent_gaps(skills, context, limit=limit)
    return {
        "gaps": gaps,
        "coverage_percent": coverage_percent(gaps),
        "metadata": metadata(context),
    }
