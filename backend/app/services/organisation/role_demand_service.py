"""Organisation-facing role and skill demand intelligence."""

from sqlalchemy.orm import Session

from app.services.market.hiring_service import (
    career_hiring,
    city_summary,
    load_careers_with_skills,
    skill_hiring,
)
from app.services.organisation.service import (
    OrganisationContext,
    load_reference_roles,
    load_reference_skills,
    metadata,
)


def get_role_demand(db: Session, context: OrganisationContext, *, limit: int = 10) -> dict:
    careers = load_careers_with_skills(db)
    return {
        "career_hiring": {career.id: career_hiring(career) for career in careers},
        "skill_hiring": skill_hiring(careers),
        "market": city_summary(context.location.name),
        "roles": load_reference_roles(db, context, limit=limit),
        "skills": load_reference_skills(db, context, limit=limit),
        "metadata": metadata(context),
    }
