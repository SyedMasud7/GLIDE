"""Transparent, location-aware demand forecasting over market signals."""

from __future__ import annotations

from collections.abc import Iterable

from app.models.market import MarketSignal
from app.services.forecasting.models import ForecastResult, ForecastPoint
from app.services.forecasting.validation import add_months, clamp_demand, linear_trend, validate_history
from app.services.market.data_sources import ReferenceMarketDataProvider
from app.services.market.market_service import MarketContext

FORECAST_METHOD = "linear_trend_reference_fallback"
FORECAST_LIMITATIONS = (
    "Estimate based on controlled reference/simulation signals, not verified labour-market data.",
    "The fallback extrapolates historical index movement and is not a guaranteed prediction.",
    "Model confidence intervals are unavailable for this lightweight reference method.",
)


def _base_result(
    *,
    target: str,
    target_type: str,
    context: MarketContext,
    horizon_months: int,
    signal: MarketSignal | None,
    data_quality: str,
    reason: str,
    career_id=None,
    skill_id=None,
) -> ForecastResult:
    return ForecastResult(
        target=target,
        target_type=target_type,
        location=context.location,
        domain=context.domain,
        career_id=career_id,
        skill_id=skill_id,
        horizon_months=horizon_months,
        forecast=(),
        trend="flat",
        method="not_available",
        confidence=None,
        data_quality=data_quality,
        historical_period_start=None,
        historical_period_end=None,
        source=signal.source if signal and signal.source else "GLIDE market reference catalog",
        source_type=signal.source_type if signal else "reference",
        source_confidence=signal.confidence if signal else None,
        source_updated_at=signal.updated_at if signal else None,
        source_freshness=signal.freshness if signal else None,
        provider_status=(
            "verified_live"
            if signal and signal.source_type == "verified" and not signal.is_simulation
            else "reference_fallback"
        ),
        is_simulation=signal.is_simulation if signal else True,
        is_reference_data=(signal.source_type == "reference" if signal else True),
        explanation=reason,
        limitations=FORECAST_LIMITATIONS,
    )


def _forecast_one(
    *,
    target: str,
    target_type: str,
    context: MarketContext,
    horizon_months: int,
    signals: list[MarketSignal],
    career_id=None,
    skill_id=None,
) -> ForecastResult:
    validated = validate_history(signals)
    latest = validated.signals[-1] if validated.signals else (signals[0] if signals else None)
    if validated.reason or latest is None:
        return _base_result(
            target=target,
            target_type=target_type,
            context=context,
            horizon_months=horizon_months,
            signal=latest,
            data_quality=validated.data_quality,
            reason=validated.reason or "No historical reference signals are available.",
            career_id=career_id,
            skill_id=skill_id,
        )

    values = [float(signal.numeric_value) for signal in validated.signals]
    slope, trend = linear_trend(values)
    forecast = tuple(
        ForecastPoint(
            period_start=add_months(latest.period_start, offset),
            demand_index=clamp_demand(values[-1] + slope * offset),
        )
        for offset in range(1, horizon_months + 1)
    )
    return ForecastResult(
        target=target,
        target_type=target_type,
        location=context.location,
        domain=context.domain,
        career_id=career_id,
        skill_id=skill_id,
        horizon_months=horizon_months,
        forecast=forecast,
        trend=trend,
        method=FORECAST_METHOD,
        confidence=None,
        data_quality=validated.data_quality,
        historical_period_start=validated.signals[0].period_start,
        historical_period_end=validated.signals[-1].period_start,
        source=latest.source or "GLIDE market reference catalog",
        source_type=latest.source_type,
        source_confidence=latest.confidence,
        source_updated_at=latest.updated_at,
        source_freshness=latest.freshness,
        provider_status=(
            "verified_live"
            if latest.source_type == "verified" and not latest.is_simulation
            else "reference_fallback"
        ),
        is_simulation=latest.is_simulation,
        is_reference_data=latest.source_type == "reference" or latest.is_simulation,
        explanation=(
            "Forecast estimate based on available reference signals using a transparent "
            "linear trend fallback over contiguous monthly history."
        ),
        limitations=FORECAST_LIMITATIONS,
    )


def _group_by_target(
    signals: Iterable[MarketSignal], target_type: str
) -> list[tuple[str, object, list[MarketSignal]]]:
    grouped: dict[object, list[MarketSignal]] = {}
    labels: dict[object, str] = {}
    for signal in signals:
        if target_type == "career":
            if signal.career is None:
                continue
            key = signal.career.id
            labels[key] = signal.career.name
        else:
            if signal.skill is None:
                continue
            key = signal.skill.id
            labels[key] = signal.skill.name
        grouped.setdefault(key, []).append(signal)
    return [(labels[key], key, grouped[key]) for key in sorted(grouped, key=str)]


def forecast_role_demand(
    provider: ReferenceMarketDataProvider,
    context: MarketContext,
    *,
    horizon_months: int,
    limit: int,
) -> list[ForecastResult]:
    signals = provider.get_role_demand_history(context, limit=limit)
    results = []
    for target, career_id, history in _group_by_target(signals, "career")[:limit]:
        results.append(
            _forecast_one(
                target=target,
                target_type="career",
                context=context,
                horizon_months=horizon_months,
                signals=history,
                career_id=career_id,
            )
        )
    if not results and context.career:
        results.append(
            _base_result(
                target=context.career,
                target_type="career",
                context=context,
                horizon_months=horizon_months,
                signal=None,
                data_quality="insufficient_data",
                reason="No historical role-demand signals are available for this location and career.",
                career_id=context.career_id,
            )
        )
    return results


def forecast_skill_demand(
    provider: ReferenceMarketDataProvider,
    context: MarketContext,
    *,
    horizon_months: int,
    limit: int,
) -> list[ForecastResult]:
    signals = provider.get_skill_demand_history(context, limit=limit)
    results = []
    for target, skill_id, history in _group_by_target(signals, "skill")[:limit]:
        results.append(
            _forecast_one(
                target=target,
                target_type="skill",
                context=context,
                horizon_months=horizon_months,
                signals=history,
                skill_id=skill_id,
            )
        )
    if not results and context.selected_skills:
        results.append(
            _base_result(
                target=context.selected_skills[0],
                target_type="skill",
                context=context,
                horizon_months=horizon_months,
                signal=None,
                data_quality="insufficient_data",
                reason="No historical skill-demand signals are available for this location and skill.",
            )
        )
    return results
