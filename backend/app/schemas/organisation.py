"""Organisation profile and intelligence response schemas."""

from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.market import MarketLocationResponse

from app.schemas.hiring import CareerHiring, HiringSummary


class OrganisationProfileResponse(BaseModel):
    id: UUID
    organisation_type: str = Field(alias="organisationType")
    company_name: str = Field(alias="companyName")
    industry: str | None = None
    size: str | None = None
    location_id: UUID | None = Field(default=None, alias="locationId")
    location: str | None = None
    settings: dict[str, object] = Field(default_factory=dict)

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class OrganisationContextResponse(BaseModel):
    organisation_id: UUID = Field(alias="organisationId")
    profile_id: UUID = Field(alias="profileId")
    organisation_type: str = Field(alias="organisationType")
    organisation_name: str = Field(alias="organisationName")
    industry: str | None = None
    size: str | None = None
    location: MarketLocationResponse

    model_config = ConfigDict(populate_by_name=True)


class OrganisationMetadataResponse(BaseModel):
    source: str
    source_type: str = Field(alias="sourceType")
    generated_at: datetime = Field(alias="generatedAt")
    is_simulation: bool = Field(alias="isSimulation")
    is_reference_data: bool = Field(alias="isReferenceData")
    data_quality: str = Field(alias="dataQuality")

    model_config = ConfigDict(populate_by_name=True)


class OrganisationProfileUpdateRequest(BaseModel):
    organisation_type: str | None = Field(default=None, alias="organisationType", max_length=30)
    company_name: str | None = Field(default=None, alias="companyName", min_length=1, max_length=255)
    industry: str | None = Field(default=None, max_length=150)
    size: str | None = Field(default=None, max_length=50)
    location: str | None = Field(default=None, min_length=1, max_length=255)
    settings: dict[str, object] | None = None

    model_config = ConfigDict(populate_by_name=True)


class OrganisationRoleDemandItem(BaseModel):
    career_id: UUID = Field(alias="careerId")
    career: str
    domain: str
    demand_index: float = Field(alias="demandIndex")
    trend: str
    relevant_skills: list[str] = Field(alias="relevantSkills")
    hiring: CareerHiring | None = None
    metadata: OrganisationMetadataResponse

    model_config = ConfigDict(populate_by_name=True)


class OrganisationSkillDemandItem(BaseModel):
    skill_id: UUID = Field(alias="skillId")
    skill: str
    category: str
    demand_index: float = Field(alias="demandIndex")
    trend: str
    importance: str
    related_roles: list[str] = Field(alias="relatedRoles")
    # Average hiring change of all careers in GLIDE that need the skill.
    hiring_change_percent: float | None = Field(default=None, alias="hiringChangePercent")
    career_count: int = Field(default=0, alias="careerCount")
    metadata: OrganisationMetadataResponse

    model_config = ConfigDict(populate_by_name=True)


class OrganisationDemandPoint(BaseModel):
    period: date
    demand_index: float = Field(alias="demandIndex")

    model_config = ConfigDict(populate_by_name=True)


class OrganisationFutureSkillItem(BaseModel):
    skill_id: UUID = Field(alias="skillId")
    skill: str
    domain: str
    related_roles: list[str] = Field(alias="relatedRoles")
    trend: str
    horizon: str | None = None
    rationale: str
    confidence: float | None = None
    history: list[OrganisationDemandPoint] = Field(default_factory=list)
    metadata: OrganisationMetadataResponse

    model_config = ConfigDict(populate_by_name=True)


class OrganisationTalentGapItem(BaseModel):
    capability: str
    category: str
    current_level: float = Field(alias="currentLevel")
    required_level: float = Field(alias="requiredLevel")
    gap: float
    severity: str
    related_roles: list[str] = Field(alias="relatedRoles")
    recommended_action_category: str = Field(alias="recommendedActionCategory")

    model_config = ConfigDict(populate_by_name=True)


class OrganisationSkillDistributionItem(BaseModel):
    skill: str
    skill_id: UUID = Field(alias="skillId")
    category: str
    workforce_share_percent: float = Field(alias="workforceSharePercent")
    coverage_percent: float = Field(alias="coveragePercent")
    concentration: str
    severity: str | None = None

    model_config = ConfigDict(populate_by_name=True)


class OrganisationCapabilityCoverageItem(BaseModel):
    category: str
    coverage_percent: float = Field(alias="coveragePercent")
    capability_count: int = Field(alias="capabilityCount")

    model_config = ConfigDict(populate_by_name=True)


class OrganisationCapabilityBreakdownItem(BaseModel):
    capability: str
    coverage_percent: float = Field(alias="coveragePercent")
    gap_count: int = Field(alias="gapCount")

    model_config = ConfigDict(populate_by_name=True)


class OrganisationWorkforceIndicators(BaseModel):
    critical_gap_count: int = Field(alias="criticalGapCount")
    high_priority_gap_count: int = Field(alias="highPriorityGapCount")
    reference_workforce_available: bool = Field(alias="referenceWorkforceAvailable")

    model_config = ConfigDict(populate_by_name=True)


class OrganisationTrendPoint(BaseModel):
    period: str
    coverage_percent: float = Field(alias="coveragePercent")

    model_config = ConfigDict(populate_by_name=True)


class OrganisationCommandCenterResponse(BaseModel):
    context: OrganisationContextResponse
    coverage_percent: float = Field(alias="coveragePercent")
    critical_skill_gaps: list[OrganisationTalentGapItem] = Field(alias="criticalSkillGaps")
    high_priority_talent_needs: list[OrganisationRoleDemandItem] = Field(alias="highPriorityTalentNeeds")
    role_demand_indicators: list[OrganisationRoleDemandItem] = Field(alias="roleDemandIndicators")
    emerging_skills: list[OrganisationFutureSkillItem] = Field(alias="emergingSkills")
    readiness_trend: list[OrganisationTrendPoint] = Field(alias="readinessTrend")
    metadata: OrganisationMetadataResponse
    reference_data_notice: str = Field(alias="referenceDataNotice")

    model_config = ConfigDict(populate_by_name=True)


class OrganisationTalentIntelligenceResponse(BaseModel):
    context: OrganisationContextResponse
    skills: list[OrganisationSkillDistributionItem]
    capabilities: list[OrganisationCapabilityCoverageItem]
    coverage_percent: float = Field(alias="coveragePercent")
    priority_capabilities: list[str] = Field(alias="priorityCapabilities")
    metadata: OrganisationMetadataResponse
    reference_data_notice: str = Field(alias="referenceDataNotice")

    model_config = ConfigDict(populate_by_name=True)


class OrganisationRoleDemandResponse(BaseModel):
    context: OrganisationContextResponse
    roles: list[OrganisationRoleDemandItem]
    skills: list[OrganisationSkillDemandItem]
    market: HiringSummary
    metadata: OrganisationMetadataResponse
    reference_data_notice: str = Field(alias="referenceDataNotice")

    model_config = ConfigDict(populate_by_name=True)


class OrganisationWorkforceInsightsResponse(BaseModel):
    context: OrganisationContextResponse
    coverage_percent: float = Field(alias="coveragePercent")
    readiness_trend: list[OrganisationTrendPoint] = Field(alias="readinessTrend")
    capability_breakdown: list[OrganisationCapabilityBreakdownItem] = Field(alias="capabilityBreakdown")
    indicators: OrganisationWorkforceIndicators
    metadata: OrganisationMetadataResponse
    reference_data_notice: str = Field(alias="referenceDataNotice")

    model_config = ConfigDict(populate_by_name=True)


class OrganisationFutureSkillsResponse(BaseModel):
    context: OrganisationContextResponse
    signals: list[OrganisationFutureSkillItem]
    metadata: OrganisationMetadataResponse
    reference_data_notice: str = Field(alias="referenceDataNotice")

    model_config = ConfigDict(populate_by_name=True)


class OrganisationTalentGapRadarResponse(BaseModel):
    context: OrganisationContextResponse
    gaps: list[OrganisationTalentGapItem]
    coverage_percent: float = Field(alias="coveragePercent")
    metadata: OrganisationMetadataResponse
    reference_data_notice: str = Field(alias="referenceDataNotice")

    model_config = ConfigDict(populate_by_name=True)
