"""Provider abstraction and the local PostgreSQL reference provider."""

from __future__ import annotations

from typing import Protocol

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.career import Career, CareerDomain, CareerSkillRequirement
from app.models.market import MarketSignal
from app.models.individual import Skill
from app.services.market.market_service import MarketContext
from app.services.nlp.normalizer import normalized_key


class MarketDataProvider(Protocol):
    """Provider contract for future verified/open market data sources."""

    def get_role_demand(self, context: MarketContext, *, limit: int) -> list[MarketSignal]: ...

    def get_skill_demand(self, context: MarketContext, *, limit: int) -> list[MarketSignal]: ...

    def get_market_trends(self, context: MarketContext, *, limit: int) -> list[MarketSignal]: ...

    def get_future_skill_signals(self, context: MarketContext, *, limit: int) -> list[MarketSignal]: ...

    def get_role_demand_history(self, context: MarketContext, *, limit: int) -> list[MarketSignal]: ...

    def get_skill_demand_history(self, context: MarketContext, *, limit: int) -> list[MarketSignal]: ...


class ReferenceMarketDataProvider:
    """Reads explicitly simulated/reference signals from PostgreSQL."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def _period_filter(self, query, context: MarketContext):
        if context.period_start is not None:
            query = query.where(MarketSignal.period_start >= context.period_start)
        if context.period_end is not None:
            query = query.where(MarketSignal.period_start <= context.period_end)
        return query

    @staticmethod
    def _latest_per_key(signals: list[MarketSignal], key_name: str) -> list[MarketSignal]:
        latest: dict[object, MarketSignal] = {}
        for signal in signals:
            key = getattr(signal, key_name)
            if key is None:
                continue
            current = latest.get(key)
            if current is None or (signal.period_start, signal.updated_at) > (
                current.period_start,
                current.updated_at,
            ):
                latest[key] = signal
        return list(latest.values())

    def get_role_demand(self, context: MarketContext, *, limit: int = 10) -> list[MarketSignal]:
        if context.location.location_id is None:
            return []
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
            .where(
                MarketSignal.location_id == context.location.location_id,
                MarketSignal.signal_type == "role_demand",
            )
        )
        if context.career_id is not None:
            query = query.where(MarketSignal.career_id == context.career_id)
        elif context.domain_slug is not None:
            query = query.where(CareerDomain.slug == context.domain_slug)
        query = self._period_filter(query, context)
        signals = list(
            self.db.scalars(query.order_by(MarketSignal.period_start.desc(), MarketSignal.updated_at.desc()))
        )
        return sorted(
            self._latest_per_key(signals, "career_id"), key=lambda item: item.numeric_value, reverse=True
        )[:limit]

    def get_skill_demand(self, context: MarketContext, *, limit: int = 10) -> list[MarketSignal]:
        if context.location.location_id is None:
            return []
        query = (
            select(MarketSignal)
            .options(
                selectinload(MarketSignal.skill)
                .selectinload(Skill.career_requirements)
                .selectinload(CareerSkillRequirement.career)
                .selectinload(Career.domain),
            )
            .where(
                MarketSignal.location_id == context.location.location_id,
                MarketSignal.signal_type == "skill_demand",
            )
        )
        query = self._period_filter(query, context)
        signals = list(self.db.scalars(query.order_by(MarketSignal.numeric_value.desc())))
        if context.selected_skills:
            requested = {normalized_key(skill) for skill in context.selected_skills}
            selected = [
                signal
                for signal in signals
                if signal.skill is not None and normalized_key(signal.skill.name) in requested
            ]
            signals = selected or signals
        if context.career_id is not None:
            signals = [
                signal
                for signal in signals
                if signal.skill is not None
                and any(
                    requirement.career_id == context.career_id
                    for requirement in signal.skill.career_requirements
                )
            ]
        elif context.domain_slug is not None:
            signals = [
                signal
                for signal in signals
                if signal.skill is not None
                and any(
                    requirement.career is not None
                    and requirement.career.career_domain_id
                    and requirement.career.domain.slug == context.domain_slug
                    for requirement in signal.skill.career_requirements
                )
            ]
        return sorted(
            self._latest_per_key(signals, "skill_id"), key=lambda item: item.numeric_value, reverse=True
        )[:limit]

    def get_market_trends(self, context: MarketContext, *, limit: int = 10) -> list[MarketSignal]:
        return self.get_role_demand(context, limit=limit)

    def get_role_demand_history(self, context: MarketContext, *, limit: int = 10) -> list[MarketSignal]:
        if context.location.location_id is None:
            return []
        query = (
            select(MarketSignal)
            .join(Career, Career.id == MarketSignal.career_id)
            .join(CareerDomain, CareerDomain.id == Career.career_domain_id)
            .options(selectinload(MarketSignal.career).selectinload(Career.domain))
            .where(
                MarketSignal.location_id == context.location.location_id,
                MarketSignal.signal_type == "role_demand",
            )
        )
        if context.career_id is not None:
            query = query.where(MarketSignal.career_id == context.career_id)
        elif context.domain_slug is not None:
            query = query.where(CareerDomain.slug == context.domain_slug)
        query = self._period_filter(query, context)
        return list(
            self.db.scalars(query.order_by(MarketSignal.period_start.asc(), MarketSignal.updated_at.asc()))
        )

    def get_skill_demand_history(self, context: MarketContext, *, limit: int = 10) -> list[MarketSignal]:
        if context.location.location_id is None:
            return []
        query = (
            select(MarketSignal)
            .options(
                selectinload(MarketSignal.skill)
                .selectinload(Skill.career_requirements)
                .selectinload(CareerSkillRequirement.career)
                .selectinload(Career.domain),
            )
            .where(
                MarketSignal.location_id == context.location.location_id,
                MarketSignal.signal_type == "skill_demand",
            )
        )
        query = self._period_filter(query, context)
        signals = list(
            self.db.scalars(query.order_by(MarketSignal.period_start.asc(), MarketSignal.updated_at.asc()))
        )
        if context.selected_skills:
            requested = {normalized_key(skill) for skill in context.selected_skills}
            signals = [
                signal
                for signal in signals
                if signal.skill is not None and normalized_key(signal.skill.name) in requested
            ]
        if context.career_id is not None:
            signals = [
                signal
                for signal in signals
                if signal.skill is not None
                and any(
                    requirement.career_id == context.career_id
                    for requirement in signal.skill.career_requirements
                )
            ]
        elif context.domain_slug is not None:
            signals = [
                signal
                for signal in signals
                if signal.skill is not None
                and any(
                    requirement.career is not None
                    and requirement.career.domain is not None
                    and requirement.career.domain.slug == context.domain_slug
                    for requirement in signal.skill.career_requirements
                )
            ]
        return signals

    def get_future_skill_signals(self, context: MarketContext, *, limit: int = 10) -> list[MarketSignal]:
        if context.location.location_id is None:
            return []
        query = (
            select(MarketSignal)
            .options(
                selectinload(MarketSignal.skill),
                selectinload(MarketSignal.career).selectinload(Career.domain),
            )
            .where(
                MarketSignal.location_id == context.location.location_id,
                MarketSignal.signal_type == "future_skill",
            )
        )
        query = self._period_filter(query, context)
        signals = list(self.db.scalars(query.order_by(MarketSignal.numeric_value.desc())))
        if context.career_id is not None:
            signals = [
                signal
                for signal in signals
                if signal.career_id == context.career_id
                or context.career_slug in (signal.provenance or {}).get("related_careers", [])
            ]
        elif context.domain_slug is not None:
            signals = [
                signal
                for signal in signals
                if (signal.provenance or {}).get("domain_slug") == context.domain_slug
            ]
        return signals[:limit]
