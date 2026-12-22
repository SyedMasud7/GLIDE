"""Historical-series validation for demand forecasting."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date

from app.models.market import MarketSignal

MIN_HISTORY_POINTS = 3


def _month_number(value: date) -> int:
    return value.year * 12 + value.month


def add_months(value: date, months: int) -> date:
    """Return the first day of a month offset from a first-of-month date."""

    absolute = _month_number(value) + months - 1
    year, month_index = divmod(absolute, 12)
    return date(year, month_index + 1, 1)


@dataclass(frozen=True)
class ValidatedHistory:
    signals: tuple[MarketSignal, ...]
    data_quality: str
    duplicate_periods_removed: int
    reason: str | None


def validate_history(signals: list[MarketSignal]) -> ValidatedHistory:
    """Sort, deduplicate, and reject sparse or insufficient monthly history."""

    if not signals:
        return ValidatedHistory((), "insufficient_data", 0, "No historical reference signals are available.")

    ordered = sorted(
        signals,
        key=lambda signal: (signal.period_start, signal.updated_at, str(signal.id)),
    )
    by_period: dict[date, MarketSignal] = {}
    for signal in ordered:
        # The latest updated row is the deterministic winner for a duplicate period.
        by_period[signal.period_start] = signal
    deduplicated = tuple(by_period[key] for key in sorted(by_period))
    duplicates_removed = len(signals) - len(deduplicated)

    if len(deduplicated) < MIN_HISTORY_POINTS:
        return ValidatedHistory(
            deduplicated,
            "insufficient_data",
            duplicates_removed,
            f"At least {MIN_HISTORY_POINTS} ordered monthly points are required.",
        )

    gaps = [
        (previous.period_start, current.period_start)
        for previous, current in zip(deduplicated, deduplicated[1:], strict=False)
        if _month_number(current.period_start) - _month_number(previous.period_start) != 1
    ]
    if gaps:
        return ValidatedHistory(
            deduplicated,
            "gapped_history",
            duplicates_removed,
            "Historical periods contain a gap; missing values were not invented.",
        )

    quality = "good" if duplicates_removed == 0 else "good_duplicate_periods_resolved"
    return ValidatedHistory(deduplicated, quality, duplicates_removed, None)


def linear_trend(values: list[float]) -> tuple[float, str]:
    """Fit a small ordinary-least-squares line without adding a heavy dependency."""

    count = len(values)
    x_mean = (count - 1) / 2
    y_mean = sum(values) / count
    denominator = sum((index - x_mean) ** 2 for index in range(count))
    slope = sum((index - x_mean) * (value - y_mean) for index, value in enumerate(values)) / denominator
    if slope > 0.1:
        return slope, "up"
    if slope < -0.1:
        return slope, "down"
    return slope, "flat"


def clamp_demand(value: float) -> float:
    return round(min(100.0, max(0.0, value)), 2)
