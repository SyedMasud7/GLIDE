"""Career simulator request and response contracts."""

from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class SimulatorRequest(BaseModel):
    target_career: str = Field(alias="targetCareer", min_length=2, max_length=255)
    hypothetical_skills: list[str] = Field(default_factory=list, alias="hypotheticalSkills", max_length=20)
    horizon_months: int = Field(default=6, alias="horizonMonths", ge=1, le=24)
    location: str | None = Field(default=None, min_length=2, max_length=255)

    model_config = ConfigDict(populate_by_name=True)


class SimulatorMetric(BaseModel):
    baseline: float
    scenario: float
    change: float
    explanation: str


class CompensationEstimate(BaseModel):
    available: bool
    currency: str
    symbol: str
    label: str
    message: str
    source: str | None = None


class SimulatorResponse(BaseModel):
    target_career: str = Field(alias="targetCareer")
    target_career_id: UUID = Field(alias="targetCareerId")
    location: str | None
    country_code: str | None = Field(alias="countryCode")
    horizon_months: int = Field(alias="horizonMonths")
    hypothetical_skills: list[str] = Field(alias="hypotheticalSkills")
    ignored_skills: list[str] = Field(default_factory=list, alias="ignoredSkills")
    baseline_readiness: float = Field(alias="baselineReadiness")
    projected_readiness: float = Field(alias="projectedReadiness")
    readiness_improvement: float = Field(alias="readinessImprovement")
    skill_gap_reduction: int = Field(alias="skillGapReduction")
    market_alignment: SimulatorMetric = Field(alias="marketAlignment")
    career_fit: SimulatorMetric = Field(alias="careerFit")
    compensation: CompensationEstimate
    methodology: str
    limitations: list[str]

    model_config = ConfigDict(populate_by_name=True)
