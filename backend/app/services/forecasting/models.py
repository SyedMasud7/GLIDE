"""Typed internal models for deterministic demand forecasts."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime
from uuid import UUID

from app.services.market.location_service import MarketLocation
from app.services.market.market_service import MarketContext


@dataclass(frozen=True)
class ForecastContext:
    """Authenticated market context plus the requested forecast horizon."""

    market_context: MarketContext
    horizon_months: int


@dataclass(frozen=True)
class ForecastPoint:
    period_start: date
    demand_index: float
    lower_bound: float | None = None
    upper_bound: float | None = None


@dataclass(frozen=True)
class ForecastResult:
    target: str
    target_type: str
    location: MarketLocation
    domain: str | None
    career_id: UUID | None
    skill_id: UUID | None
    horizon_months: int
    forecast: tuple[ForecastPoint, ...]
    trend: str
    method: str
    confidence: float | None
    data_quality: str
    historical_period_start: date | None
    historical_period_end: date | None
    source: str
    source_type: str
    source_confidence: float | None
    source_updated_at: datetime | None
    source_freshness: str | None
    provider_status: str
    is_simulation: bool
    is_reference_data: bool
    explanation: str
    limitations: tuple[str, ...]
