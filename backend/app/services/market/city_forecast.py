"""Six-month outlook for a city's hiring index.

Hiring has strong seasons, so each month starts from the same month a year earlier and is
adjusted by the average yearly change of the latest three published periods. The typical
error comes from applying the same rule to months that are already known.
"""

from __future__ import annotations

from dataclasses import dataclass
from statistics import mean

from app.services.market.india_hiring import MONTHS, CityHiring

HORIZON = 6
RECENT_PERIODS = 3


@dataclass(frozen=True)
class CityForecast:
    points: tuple[tuple[str, int], ...]
    typical_error_percent: float
    recent_change_percent: float


def _next_year(month: str) -> str:
    year, number = month.split("-")
    return f"{int(year) + 1}-{number}"


def _growths(city: CityHiring) -> list[float]:
    """Yearly change for each published period; October and November count as one."""

    monthly = [
        now / before
        for now, before in zip(city.index[: len(city.previous_index)], city.previous_index, strict=True)
    ]
    before, now = city.october_november
    return [value - 1 for value in monthly] + [now / before - 1]


def typical_error(city: CityHiring) -> float:
    """Average miss, in percent, when the rule is applied to known months."""

    growths = _growths(city)
    errors = [
        abs(
            city.previous_index[position] * (1 + mean(growths[position - RECENT_PERIODS : position])) / actual
            - 1
        )
        for position, actual in enumerate(city.index[: len(city.previous_index)])
        if position >= RECENT_PERIODS
    ]
    return round(100 * mean(errors), 1)


def forecast_city(city: CityHiring) -> CityForecast:
    change = mean(_growths(city)[-RECENT_PERIODS:])
    return CityForecast(
        points=tuple(
            (_next_year(month), round(value * (1 + change)))
            for month, value in list(zip(MONTHS, city.index, strict=True))[:HORIZON]
        ),
        typical_error_percent=typical_error(city),
        recent_change_percent=round(100 * change, 1),
    )
