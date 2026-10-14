"""Organisation-facing role and skill demand intelligence."""

from sqlalchemy.orm import Session

from app.services.organisation.service import (
    OrganisationContext,
    load_reference_roles,
    load_reference_skills,
    metadata,
)


def get_role_demand(db: Session, context: OrganisationContext, *, limit: int = 10) -> dict:
    return {
        "roles": load_reference_roles(db, context, limit=limit),
        "skills": load_reference_skills(db, context, limit=limit),
        "metadata": metadata(context),
    }
