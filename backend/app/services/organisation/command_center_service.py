"""Organisation command-center orchestration."""

from sqlalchemy.orm import Session

from app.services.organisation.future_skill_service import get_future_skills
from app.services.organisation.role_demand_service import get_role_demand
from app.services.organisation.service import OrganisationContext, metadata
from app.services.organisation.talent_gap_service import get_talent_gap_radar
from app.services.organisation.workforce_insights_service import get_workforce_insights


def get_command_center(db: Session, context: OrganisationContext, *, limit: int = 10) -> dict:
    role_data = get_role_demand(db, context, limit=limit)
    gap_data = get_talent_gap_radar(db, context, limit=limit)
    future_data = get_future_skills(db, context, limit=limit)
    workforce_data = get_workforce_insights(db, context, limit=limit)
    return {
        "coverage_percent": gap_data["coverage_percent"],
        "critical_skill_gaps": gap_data["gaps"],
        "high_priority_talent_needs": role_data["roles"][:5],
        "role_demand_indicators": role_data["roles"],
        "emerging_skills": future_data["signals"],
        "readiness_trend": workforce_data["readiness_trend"],
        "metadata": metadata(context),
    }
