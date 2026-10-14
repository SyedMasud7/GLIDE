"""Organisation-oriented future-skill signals over Pass 8 reference data."""

from sqlalchemy.orm import Session

from app.services.organisation.service import OrganisationContext, load_reference_future_skills, metadata


def get_future_skills(db: Session, context: OrganisationContext, *, limit: int = 10) -> dict:
    return {
        "signals": load_reference_future_skills(db, context, limit=limit),
        "metadata": metadata(context),
    }
