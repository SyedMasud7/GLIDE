"""Market context and shared market-intelligence orchestration."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.career import Career, CareerDomain
from app.models.individual import CareerTarget, IndividualProfile, IndividualSkill
from app.services.market.location_service import MarketLocation, resolve_market_location
from app.services.nlp.normalizer import slugify


@dataclass(frozen=True)
class MarketContext:
    profile_id: UUID
    location: MarketLocation
    domain: str | None
    domain_slug: str | None
    career: str | None
    career_slug: str | None
    career_id: UUID | None
    experience_level: str | None
    selected_skills: tuple[str, ...]
    period_start: date | None
    period_end: date | None


def _find_career(db: Session, value: str | None) -> Career | None:
    if not value:
        return None
    key = value.strip().casefold()
    slug = slugify(value)
    return db.scalar(
        select(Career)
        .options(selectinload(Career.domain))
        .where((Career.name.ilike(key)) | (Career.slug.ilike(slug)))
    )


def _find_domain(db: Session, value: str | None) -> CareerDomain | None:
    if not value:
        return None
    key = value.strip().casefold()
    return db.scalar(
        select(CareerDomain).where((CareerDomain.name.ilike(key)) | (CareerDomain.slug.ilike(key)))
    )


def _split_skills(values: list[str] | None) -> tuple[str, ...]:
    if not values:
        return ()
    result: list[str] = []
    for value in values:
        result.extend(item.strip() for item in value.split(",") if item.strip())
    return tuple(dict.fromkeys(result))


def build_market_context(
    db: Session,
    account_id: UUID,
    *,
    requested_location: str | None = None,
    domain: str | None = None,
    career: str | None = None,
    experience_level: str | None = None,
    selected_skills: list[str] | None = None,
    period_start: date | None = None,
    period_end: date | None = None,
) -> MarketContext | None:
    profile = db.scalar(
        select(IndividualProfile)
        .where(IndividualProfile.account_id == account_id)
        .options(
            selectinload(IndividualProfile.location),
            selectinload(IndividualProfile.career_domain),
            selectinload(IndividualProfile.career_targets).selectinload(CareerTarget.career),
            selectinload(IndividualProfile.skills).selectinload(IndividualSkill.skill),
        )
    )
    if profile is None:
        return None

    requested_career = _find_career(db, career)
    if career and requested_career is None:
        return None
    active_target = next(
        (
            target.career
            for target in sorted(profile.career_targets, key=lambda item: (item.priority, str(item.id)))
            if target.career is not None
        ),
        None,
    )
    selected_career = requested_career or active_target
    selected_domain = _find_domain(db, domain)
    if domain and selected_domain is None:
        return None
    if (
        selected_career is not None
        and selected_domain is not None
        and selected_career.career_domain_id != selected_domain.id
    ):
        return None
    selected_domain = selected_domain or (
        selected_career.domain if selected_career is not None else profile.career_domain
    )
    location = resolve_market_location(
        db,
        requested=requested_location,
        profile_location=profile.location,
    )
    profile_skills = tuple(item.skill.name for item in profile.skills if item.skill is not None)
    skills = _split_skills(selected_skills) or profile_skills
    return MarketContext(
        profile_id=profile.id,
        location=location,
        domain=selected_domain.name if selected_domain else domain,
        domain_slug=selected_domain.slug if selected_domain else None,
        career=selected_career.name if selected_career else career,
        career_slug=selected_career.slug if selected_career else None,
        career_id=selected_career.id if selected_career else None,
        experience_level=experience_level
        or (selected_career.typical_experience_level if selected_career else None),
        selected_skills=skills,
        period_start=period_start,
        period_end=period_end,
    )
