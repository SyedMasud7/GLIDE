"""Published hiring figures shared by the Individual and Organisation portals."""

from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class _HiringModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class HiringMonth(_HiringModel):
    month: str
    index: int


class CityForecastResponse(_HiringModel):
    points: list[HiringMonth]
    # Average miss when the same rule is applied to months that are already known.
    typical_error_percent: float
    recent_change_percent: float


class CityHiringResponse(_HiringModel):
    name: str
    change_percent: float
    series: list[HiringMonth]
    forecast: CityForecastResponse


class HiringSource(_HiringModel):
    name: str
    url: str
    comparison: str
    note: str
    reviewed_on: date


class CareerHiring(_HiringModel):
    category: str
    change_percent: float


class HiringSummary(_HiringModel):
    city: CityHiringResponse | None
    india_change_percent: float
    source: HiringSource


class CareerHiringItem(CareerHiring):
    career_id: UUID
    career: str


class SkillHiringItem(_HiringModel):
    skill_id: UUID
    skill: str
    career_count: int
    change_percent: float


class MarketHiringResponse(HiringSummary):
    career: CareerHiringItem | None
    related: list[CareerHiringItem]
    skills: list[SkillHiringItem]
