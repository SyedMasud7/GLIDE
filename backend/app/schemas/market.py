"""Typed Pass 8 market-intelligence response shapes."""

from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class MarketSourceMetadata(BaseModel):
    source: str
    source_type: str = Field(alias="sourceType")
    confidence: float | None = None
    updated_at: datetime = Field(alias="updatedAt")
    period_start: date = Field(alias="periodStart")
    period_end: date | None = Field(default=None, alias="periodEnd")
    horizon: str | None = None
    is_simulation: bool = Field(alias="isSimulation")
    is_reference_data: bool = Field(default=True, alias="isReferenceData")
    source_url: str | None = Field(default=None, alias="sourceUrl")
    retrieved_at: datetime | None = Field(default=None, alias="retrievedAt")
    freshness: str | None = None
    provider_status: str = Field(default="reference_fallback", alias="providerStatus")
    verification_note: str | None = Field(default=None, alias="verificationNote")

    model_config = ConfigDict(populate_by_name=True)


class MarketLocationResponse(BaseModel):
    name: str | None
    region: str | None = None
    country_code: str | None = Field(default=None, alias="countryCode")

    model_config = ConfigDict(populate_by_name=True)


class RoleDemandItem(BaseModel):
    career_id: UUID = Field(alias="careerId")
    career: str
    domain: str
    demand_index: float = Field(alias="demandIndex")
    demand_level: str = Field(alias="demandLevel")
    trend: str
    openings_count: int | None = Field(default=None, alias="openingsCount")
    relevant_skills: list[str] = Field(default_factory=list, alias="relevantSkills")
    metadata: MarketSourceMetadata

    model_config = ConfigDict(populate_by_name=True)


class RoleDemandResponse(BaseModel):
    location: MarketLocationResponse
    domain: str | None = None
    career: str | None = None
    roles: list[RoleDemandItem]
    reference_data_notice: str = Field(alias="referenceDataNotice")

    model_config = ConfigDict(populate_by_name=True)


class SkillDemandItem(BaseModel):
    skill_id: UUID = Field(alias="skillId")
    skill: str
    category: str
    demand_index: float = Field(alias="demandIndex")
    demand_level: str = Field(alias="demandLevel")
    trend: str
    openings_count: int | None = Field(default=None, alias="openingsCount")
    related_careers: list[str] = Field(default_factory=list, alias="relatedCareers")
    metadata: MarketSourceMetadata

    model_config = ConfigDict(populate_by_name=True)


class SkillDemandResponse(BaseModel):
    location: MarketLocationResponse
    domain: str | None = None
    career: str | None = None
    skills: list[SkillDemandItem]
    reference_data_notice: str = Field(alias="referenceDataNotice")

    model_config = ConfigDict(populate_by_name=True)


class FutureSkillSignalItem(BaseModel):
    skill_id: UUID = Field(alias="skillId")
    skill: str
    domain: str
    related_careers: list[str] = Field(default_factory=list, alias="relatedCareers")
    trend: str
    horizon: str | None = None
    demand_index: float = Field(alias="demandIndex")
    confidence: float | None = None
    rationale: str
    metadata: MarketSourceMetadata

    model_config = ConfigDict(populate_by_name=True)


class FutureSkillResponse(BaseModel):
    location: MarketLocationResponse
    domain: str | None = None
    career: str | None = None
    signals: list[FutureSkillSignalItem]
    reference_data_notice: str = Field(alias="referenceDataNotice")

    model_config = ConfigDict(populate_by_name=True)


class MarketPulseResponse(BaseModel):
    location: MarketLocationResponse
    career: str | None = None
    domain: str | None = None
    demand_index: float | None = Field(default=None, alias="demandIndex")
    demand_level: str | None = Field(default=None, alias="demandLevel")
    trend: str | None = None
    top_roles: list[RoleDemandItem] = Field(default_factory=list, alias="topRoles")
    top_skills: list[SkillDemandItem] = Field(default_factory=list, alias="topSkills")
    emerging_skills: list[FutureSkillSignalItem] = Field(default_factory=list, alias="emergingSkills")
    metadata: MarketSourceMetadata | None = None
    reference_data_notice: str = Field(alias="referenceDataNotice")

    model_config = ConfigDict(populate_by_name=True)


class MarketTrendPoint(BaseModel):
    month: str
    roles: int


class MarketTrendsResponse(BaseModel):
    trends: list[MarketTrendPoint]


class ForecastPointResponse(BaseModel):
    period_start: date = Field(alias="periodStart")
    demand_index: float = Field(alias="demandIndex")
    lower_bound: float | None = Field(default=None, alias="lowerBound")
    upper_bound: float | None = Field(default=None, alias="upperBound")

    model_config = ConfigDict(populate_by_name=True)


class DemandForecastItem(BaseModel):
    target: str
    target_type: str = Field(alias="targetType")
    location: MarketLocationResponse
    domain: str | None = None
    career_id: UUID | None = Field(default=None, alias="careerId")
    skill_id: UUID | None = Field(default=None, alias="skillId")
    horizon_months: int = Field(alias="horizonMonths")
    forecast: list[ForecastPointResponse]
    trend: str
    method: str
    confidence: float | None = None
    data_quality: str = Field(alias="dataQuality")
    historical_period_start: date | None = Field(default=None, alias="historicalPeriodStart")
    historical_period_end: date | None = Field(default=None, alias="historicalPeriodEnd")
    source: str
    source_type: str = Field(alias="sourceType")
    source_confidence: float | None = Field(default=None, alias="sourceConfidence")
    source_updated_at: datetime | None = Field(default=None, alias="sourceUpdatedAt")
    source_freshness: str | None = Field(default=None, alias="sourceFreshness")
    provider_status: str = Field(default="reference_fallback", alias="providerStatus")
    is_simulation: bool = Field(alias="isSimulation")
    is_reference_data: bool = Field(alias="isReferenceData")
    explanation: str
    limitations: list[str]

    model_config = ConfigDict(populate_by_name=True)


class DemandForecastResponse(BaseModel):
    location: MarketLocationResponse
    forecasts: list[DemandForecastItem]
    reference_data_notice: str = Field(alias="referenceDataNotice")

    model_config = ConfigDict(populate_by_name=True)
