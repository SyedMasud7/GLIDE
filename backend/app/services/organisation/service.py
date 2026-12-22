"""Shared organisation context and anonymized reference intelligence helpers."""

from __future__ import annotations

from dataclasses import dataclass, replace
from datetime import date, datetime, UTC
from hashlib import sha256
from statistics import mean
from collections.abc import Iterable
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.career import Career, CareerDomain, CareerSkillRequirement
from app.models.individual import Skill
from app.models.market import MarketSignal
from app.models.organisation import OrganisationAccount, OrganisationProfile
from app.services.market.location_service import MarketLocation, resolve_market_location


@dataclass(frozen=True)
class OrganisationContext:
    organisation_id: UUID
    profile_id: UUID
    organisation_type: str
    organisation_name: str
    industry: str | None
    size: str | None
    location: MarketLocation
    industry_domain_slug: str | None
    scenario_key: str
    scenario_modifier: float


@dataclass(frozen=True)
class OrganisationMetadata:
    source: str
    source_type: str
    generated_at: datetime
    is_simulation: bool
    is_reference_data: bool
    data_quality: str


@dataclass(frozen=True)
class ReferenceRole:
    career_id: UUID
    career: str
    domain: str
    demand_index: float
    trend: str
    relevant_skills: tuple[str, ...]
    source: str
    source_type: str
    updated_at: datetime
    is_simulation: bool


@dataclass(frozen=True)
class ReferenceSkill:
    skill_id: UUID
    skill: str
    category: str
    demand_index: float
    trend: str
    related_roles: tuple[str, ...]
    source: str
    source_type: str
    updated_at: datetime
    is_simulation: bool


@dataclass(frozen=True)
class ReferenceFutureSkill:
    skill_id: UUID
    skill: str
    domain: str
    related_roles: tuple[str, ...]
    trend: str
    horizon: str | None
    rationale: str
    confidence: float | None
    source: str
    source_type: str
    updated_at: datetime
    is_simulation: bool
    history: tuple[tuple[date, float], ...] = ()


@dataclass(frozen=True)
class TalentGap:
    capability: str
    category: str
    current_level: float
    required_level: float
    gap: float
    severity: str
    related_roles: tuple[str, ...]
    recommended_action_category: str


INDUSTRY_DOMAIN_HINTS = {
    "finance-accounting": ("finance", "bank", "account", "insurance", "fintech"),
    "technology-data": ("technology", "software", "data", "saas", "information", "ai"),
    "engineering": ("engineering", "manufacturing", "automotive", "construction"),
    "healthcare": ("health", "hospital", "clinic", "medical", "pharma"),
    "education": ("education", "school", "university", "learning"),
    "marketing-sales": ("marketing", "sales", "advertising", "media"),
    "human-resources": ("human resource", "people", "hr"),
    "operations": ("operations", "logistics", "supply", "retail"),
}


def _industry_domain_slug(industry: str | None) -> str | None:
    if not industry:
        return None
    value = industry.casefold()
    for domain_slug, hints in INDUSTRY_DOMAIN_HINTS.items():
        if any(hint in value for hint in hints):
            return domain_slug
    return None


def _scenario_modifier(organisation_id: UUID, organisation_type: str, size: str | None) -> float:
    digest = sha256(f"{organisation_id}:{organisation_type}:{size or ''}".encode()).digest()
    return round(0.94 + (digest[0] / 255) * 0.12, 4)


def build_organisation_context(
    db: Session,
    account: OrganisationAccount,
    *,
    requested_location: str | None = None,
) -> OrganisationContext | None:
    profile = db.scalar(
        select(OrganisationProfile)
        .where(OrganisationProfile.account_id == account.id)
        .options(selectinload(OrganisationProfile.location))
    )
    if profile is None:
        return None
    location = resolve_market_location(db, requested=requested_location, profile_location=profile.location)
    if not location.reference_supported:
        # A city without reference signals uses the overall reference baseline.
        location = replace(location, location_id=None)
    scenario_key = ":".join(
        (
            str(account.id),
            account.organisation_type,
            profile.industry or "unspecified",
            profile.size or "unspecified",
            location.name or "unspecified",
        )
    )
    return OrganisationContext(
        organisation_id=account.id,
        profile_id=profile.id,
        organisation_type=account.organisation_type,
        organisation_name=profile.company_name,
        industry=profile.industry,
        size=profile.size,
        location=location,
        industry_domain_slug=_industry_domain_slug(profile.industry),
        scenario_key=scenario_key,
        scenario_modifier=_scenario_modifier(account.id, account.organisation_type, profile.size),
    )


def metadata(
    context: OrganisationContext, *, data_quality: str = "reference_simulation"
) -> OrganisationMetadata:
    return OrganisationMetadata(
        source="GLIDE anonymized organisation reference scenario",
        source_type="reference",
        generated_at=datetime.now(UTC),
        is_simulation=True,
        is_reference_data=True,
        data_quality=data_quality,
    )


def _clamp(value: float, lower: float = 0.0, upper: float = 100.0) -> float:
    return round(min(upper, max(lower, value)), 2)


def _latest_by_key(signals: Iterable[MarketSignal], key_factory) -> list[MarketSignal]:
    latest: dict[object, MarketSignal] = {}
    for signal in signals:
        key = key_factory(signal)
        previous = latest.get(key)
        if previous is None or (signal.period_start, signal.updated_at, str(signal.id)) > (
            previous.period_start,
            previous.updated_at,
            str(previous.id),
        ):
            latest[key] = signal
    return list(latest.values())


def _role_signals(db: Session, context: OrganisationContext) -> list[MarketSignal]:
    query = (
        select(MarketSignal)
        .join(Career, Career.id == MarketSignal.career_id)
        .join(CareerDomain, CareerDomain.id == Career.career_domain_id)
        .options(
            selectinload(MarketSignal.career)
            .selectinload(Career.skill_requirements)
            .selectinload(CareerSkillRequirement.skill),
            selectinload(MarketSignal.career).selectinload(Career.domain),
        )
        .where(MarketSignal.signal_type == "role_demand")
    )
    if context.location.location_id is not None:
        query = query.where(MarketSignal.location_id == context.location.location_id)
    if context.industry_domain_slug is not None:
        query = query.where(CareerDomain.slug == context.industry_domain_slug)
    return _latest_by_key(db.scalars(query).all(), lambda signal: (signal.career_id, signal.location_id))


def load_reference_roles(
    db: Session, context: OrganisationContext, *, limit: int = 10
) -> list[ReferenceRole]:
    signals = _role_signals(db, context)
    grouped: dict[UUID, list[MarketSignal]] = {}
    for signal in signals:
        if signal.career is not None:
            grouped.setdefault(signal.career.id, []).append(signal)
    roles: list[ReferenceRole] = []
    for career_id, career_signals in grouped.items():
        signal = career_signals[0]
        career = signal.career
        if career is None or career.domain is None:
            continue
        value = _clamp(mean(float(item.numeric_value) for item in career_signals) * context.scenario_modifier)
        skills = tuple(
            requirement.skill.name
            for requirement in career.skill_requirements
            if requirement.skill is not None
        )
        roles.append(
            ReferenceRole(
                career_id=career_id,
                career=career.name,
                domain=career.domain.name,
                demand_index=value,
                trend=signal.trend_direction or "flat",
                relevant_skills=skills,
                source=signal.source or "GLIDE market reference catalog",
                source_type=signal.source_type,
                updated_at=signal.updated_at,
                is_simulation=signal.is_simulation,
            )
        )
    return sorted(roles, key=lambda item: (-item.demand_index, item.career))[:limit]


def _skill_signals(db: Session, context: OrganisationContext) -> list[MarketSignal]:
    query = (
        select(MarketSignal)
        .options(
            selectinload(MarketSignal.skill)
            .selectinload(Skill.career_requirements)
            .selectinload(CareerSkillRequirement.career)
            .selectinload(Career.domain),
        )
        .where(MarketSignal.signal_type == "skill_demand")
    )
    if context.location.location_id is not None:
        query = query.where(MarketSignal.location_id == context.location.location_id)
    signals = _latest_by_key(db.scalars(query).all(), lambda signal: (signal.skill_id, signal.location_id))
    if context.industry_domain_slug is not None:
        signals = [
            signal
            for signal in signals
            if signal.skill is not None
            and any(
                requirement.career is not None
                and requirement.career.domain is not None
                and requirement.career.domain.slug == context.industry_domain_slug
                for requirement in signal.skill.career_requirements
            )
        ]
    return signals


def load_reference_skills(
    db: Session, context: OrganisationContext, *, limit: int = 15
) -> list[ReferenceSkill]:
    signals = _skill_signals(db, context)
    grouped: dict[UUID, list[MarketSignal]] = {}
    for signal in signals:
        if signal.skill is not None:
            grouped.setdefault(signal.skill.id, []).append(signal)
    skills: list[ReferenceSkill] = []
    for skill_id, skill_signals in grouped.items():
        signal = skill_signals[0]
        skill = signal.skill
        if skill is None:
            continue
        related_roles = tuple(
            sorted(
                {
                    requirement.career.name
                    for requirement in skill.career_requirements
                    if requirement.career is not None
                }
            )
        )
        skills.append(
            ReferenceSkill(
                skill_id=skill_id,
                skill=skill.name,
                category=skill.category,
                demand_index=_clamp(
                    mean(float(item.numeric_value) for item in skill_signals) * context.scenario_modifier
                ),
                trend=signal.trend_direction or "flat",
                related_roles=related_roles,
                source=signal.source or "GLIDE market reference catalog",
                source_type=signal.source_type,
                updated_at=signal.updated_at,
                is_simulation=signal.is_simulation,
            )
        )
    return sorted(skills, key=lambda item: (-item.demand_index, item.skill))[:limit]


def _skill_demand_history(
    db: Session,
    context: OrganisationContext,
    skill_ids: Iterable[UUID],
) -> dict[UUID, tuple[tuple[date, float], ...]]:
    """Monthly reference demand per skill, averaged across the matching locations."""

    query = select(MarketSignal.skill_id, MarketSignal.period_start, MarketSignal.numeric_value).where(
        MarketSignal.signal_type == "skill_demand",
        MarketSignal.skill_id.in_(list(skill_ids)),
    )
    if context.location.location_id is not None:
        query = query.where(MarketSignal.location_id == context.location.location_id)
    grouped: dict[UUID, dict[date, list[float]]] = {}
    for skill_id, period, value in db.execute(query):
        if period is not None and value is not None:
            grouped.setdefault(skill_id, {}).setdefault(period, []).append(float(value))
    return {
        skill_id: tuple(
            (period, _clamp(mean(values) * context.scenario_modifier))
            for period, values in sorted(periods.items())
        )
        for skill_id, periods in grouped.items()
    }


def load_reference_future_skills(
    db: Session,
    context: OrganisationContext,
    *,
    limit: int = 10,
) -> list[ReferenceFutureSkill]:
    query = (
        select(MarketSignal)
        .options(
            selectinload(MarketSignal.skill), selectinload(MarketSignal.career).selectinload(Career.domain)
        )
        .where(MarketSignal.signal_type == "future_skill")
    )
    if context.location.location_id is not None:
        query = query.where(MarketSignal.location_id == context.location.location_id)
    signals = _latest_by_key(db.scalars(query).all(), lambda signal: (signal.skill_id, signal.location_id))
    if context.industry_domain_slug is not None:
        signals = [
            signal
            for signal in signals
            if (signal.provenance or {}).get("domain_slug") == context.industry_domain_slug
        ]
    history = _skill_demand_history(
        db, context, {signal.skill_id for signal in signals if signal.skill_id is not None}
    )
    results: list[ReferenceFutureSkill] = []
    for signal in signals:
        if signal.skill is None:
            continue
        provenance = signal.provenance or {}
        results.append(
            ReferenceFutureSkill(
                skill_id=signal.skill.id,
                skill=signal.skill.name,
                domain=provenance.get("domain_name") or "Shared capability",
                related_roles=tuple(provenance.get("related_career_names", [])),
                trend=signal.trend_direction or "up",
                horizon=signal.horizon,
                rationale=provenance.get("rationale", "Potential future relevance signal."),
                confidence=signal.confidence,
                source=signal.source or "GLIDE market reference catalog",
                source_type=signal.source_type,
                updated_at=signal.updated_at,
                is_simulation=signal.is_simulation,
                history=history.get(signal.skill.id, ()),
            )
        )
    return sorted(results, key=lambda item: (-float(item.confidence or 0), item.skill))[:limit]


def gap_severity(gap: float) -> tuple[str, str]:
    """Severity and suggested kind of action for a gap in points out of 100."""

    if gap >= 32:
        return "Critical", "prioritize hiring and targeted upskilling"
    if gap >= 20:
        return "High", "build a focused development or hiring plan"
    if gap >= 10:
        return "Moderate", "monitor and develop through planned learning"
    return "Healthy", "maintain capability and monitor demand"


def make_talent_gaps(
    skills: list[ReferenceSkill], context: OrganisationContext, *, limit: int = 10
) -> list[TalentGap]:
    gaps: list[TalentGap] = []
    for skill in skills:
        digest = sha256(f"{context.scenario_key}:{skill.skill}".encode()).digest()
        current = round(42 + (digest[0] / 255) * 26, 2)
        required = round(min(92.0, 66 + skill.demand_index * 0.22), 2)
        gap = round(max(0.0, required - current), 2)
        severity, action = gap_severity(gap)
        gaps.append(
            TalentGap(
                capability=skill.skill,
                category=skill.category,
                current_level=current,
                required_level=required,
                gap=gap,
                severity=severity,
                related_roles=skill.related_roles,
                recommended_action_category=action,
            )
        )
    severity_order = {"Critical": 0, "High": 1, "Moderate": 2, "Healthy": 3}
    return sorted(gaps, key=lambda item: (severity_order[item.severity], -item.gap, item.capability))[:limit]


def coverage_percent(gaps: list[TalentGap]) -> float:
    if not gaps:
        return 0.0
    return round(mean(min(100.0, (gap.current_level / gap.required_level) * 100) for gap in gaps), 2)
