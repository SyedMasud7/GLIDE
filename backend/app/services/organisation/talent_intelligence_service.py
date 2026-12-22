"""Organisation capability and skill-distribution intelligence."""

from statistics import mean

from sqlalchemy.orm import Session

from app.services.organisation.service import (
    OrganisationContext,
    coverage_percent,
    load_reference_skills,
    make_talent_gaps,
    metadata,
)


def get_talent_intelligence(db: Session, context: OrganisationContext, *, limit: int = 15) -> dict:
    skills = load_reference_skills(db, context, limit=limit)
    gaps = make_talent_gaps(skills, context, limit=limit)
    coverage_by_capability = {
        gap.capability: round(min(100.0, gap.current_level / gap.required_level * 100), 2) for gap in gaps
    }
    severity_by_capability = {gap.capability: gap.severity for gap in gaps}
    distribution = [
        {
            "skill": skill.skill,
            "skill_id": skill.skill_id,
            "category": skill.category,
            "workforce_share_percent": round(
                skill.demand_index / max(sum(item.demand_index for item in skills), 1) * 100, 2
            ),
            "coverage_percent": coverage_by_capability.get(skill.skill, 0.0),
            "severity": severity_by_capability.get(skill.skill),
            "concentration": "high"
            if skill.demand_index >= 75
            else "moderate"
            if skill.demand_index >= 55
            else "low",
        }
        for skill in skills
    ]
    categories: dict[str, list[float]] = {}
    for item in distribution:
        categories.setdefault(str(item["category"]), []).append(float(item["coverage_percent"]))  # type: ignore
    capabilities = [
        {"category": category, "coverage_percent": round(mean(values), 2), "capability_count": len(values)}
        for category, values in sorted(categories.items())
    ]
    return {
        "skills": distribution,
        "capabilities": capabilities,
        "coverage_percent": coverage_percent(gaps),
        "priority_capabilities": [gap.capability for gap in gaps if gap.severity in {"Critical", "High"}][:5],
        "metadata": metadata(context),
    }
