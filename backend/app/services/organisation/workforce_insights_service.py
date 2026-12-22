"""Anonymized workforce-readiness and capability trend indicators."""

from statistics import mean

from sqlalchemy.orm import Session

from app.services.organisation.service import (
    OrganisationContext,
    load_reference_skills,
    make_talent_gaps,
    metadata,
)


def get_workforce_insights(db: Session, context: OrganisationContext, *, limit: int = 10) -> dict:
    # Same skill pool as the Talent Gap Radar, so both report the same gaps and coverage.
    skills = load_reference_skills(db, context, limit=max(limit, 15))
    gaps = make_talent_gaps(skills, context, limit=max(limit, 10))
    current_coverage = (
        round(mean(min(100.0, gap.current_level / gap.required_level * 100) for gap in gaps), 2)
        if gaps
        else 0.0
    )
    trends = [
        {
            "period": f"reference-{index}",
            "coverage_percent": round(max(0.0, current_coverage - (4 - index) * 1.5), 2),
        }
        for index in range(5)
    ]
    departments: dict[str, list[float]] = {}
    for gap in gaps:
        departments.setdefault(gap.category, []).append(gap.current_level / gap.required_level * 100)
    breakdown = [
        {
            "capability": category,
            "coverage_percent": round(mean(values), 2),
            "gap_count": sum(1 for gap in gaps if gap.category == category and gap.severity != "Healthy"),
        }
        for category, values in sorted(departments.items())
    ]
    return {
        "coverage_percent": current_coverage,
        "readiness_trend": trends,
        "capability_breakdown": breakdown,
        "indicators": {
            "critical_gap_count": sum(1 for gap in gaps if gap.severity == "Critical"),
            "high_priority_gap_count": sum(1 for gap in gaps if gap.severity == "High"),
            "reference_workforce_available": False,
        },
        "metadata": metadata(context),
    }
