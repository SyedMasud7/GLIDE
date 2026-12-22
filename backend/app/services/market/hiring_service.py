"""Hiring change for careers and skills, from published Indian figures."""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.career import Career, CareerSkillRequirement
from app.services.market import india_hiring
from app.services.market.city_forecast import forecast_city


@dataclass(frozen=True)
class SkillHiring:
    skill_id: UUID
    skill: str
    career_count: int
    change_percent: float


def load_careers_with_skills(db: Session) -> list[Career]:
    return list(
        db.scalars(
            select(Career)
            .where(Career.skill_requirements.any())
            .options(
                selectinload(Career.domain),
                selectinload(Career.skill_requirements).selectinload(CareerSkillRequirement.skill),
            )
            .order_by(Career.name)
        )
    )


def skill_hiring(careers: Iterable[Career]) -> dict[UUID, SkillHiring]:
    """Average hiring change of the careers that need a skill. Required skills count twice."""

    needs: dict[UUID, list[tuple[CareerSkillRequirement, float]]] = {}
    for career in careers:
        category = india_hiring.category_for(career.slug)
        if category is not None:
            for requirement in career.skill_requirements:
                needs.setdefault(requirement.skill_id, []).append((requirement, category.change_percent))
    result = {}
    for skill_id, items in needs.items():
        weights = [2 if item.requirement_type == "required" else 1 for item, _ in items]
        change = sum(value * weight for (_, value), weight in zip(items, weights, strict=True))
        result[skill_id] = SkillHiring(
            skill_id, items[0][0].skill.name, len(items), round(change / sum(weights), 1)
        )
    return result


def career_hiring(career: Career) -> dict | None:
    category = india_hiring.category_for(career.slug)
    if category is None:
        return None
    return {"category": category.name, "change_percent": category.change_percent}


def city_summary(location_name: str | None) -> dict:
    """The city's index, or ``None`` when the report does not cover the place."""

    city = india_hiring.city_hiring(location_name)
    forecast = forecast_city(city) if city else None
    return {
        "city": {
            "name": city.name,
            "change_percent": city.change_percent,
            "series": [{"month": month, "index": index} for month, index in city.series],
            "forecast": {
                "points": [{"month": month, "index": index} for month, index in forecast.points],
                "typical_error_percent": forecast.typical_error_percent,
                "recent_change_percent": forecast.recent_change_percent,
            },
        }
        if city and forecast
        else None,
        "india_change_percent": india_hiring.INDIA_CHANGE_PERCENT,
        "source": {
            "name": india_hiring.SOURCE_NAME,
            "url": india_hiring.SOURCE_URL,
            "comparison": india_hiring.COMPARISON,
            "note": india_hiring.SOURCE_NOTE,
            "reviewed_on": india_hiring.REVIEWED_ON,
        },
    }
