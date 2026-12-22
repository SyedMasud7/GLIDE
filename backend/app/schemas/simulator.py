"""Career simulator request and response contracts."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class SimulatorRequest(BaseModel):
    target_career: str = Field(alias="targetCareer", min_length=2, max_length=255)
    hypothetical_skills: list[str] = Field(default_factory=list, alias="hypotheticalSkills", max_length=20)
    hypothetical_skill_levels: dict[str, str] = Field(default_factory=dict, alias="hypotheticalSkillLevels")
    horizon_months: int = Field(default=6, alias="horizonMonths", ge=1, le=24)
    experience_months: int = Field(default=0, alias="experienceMonths", ge=0, le=24)
    location: str | None = Field(default=None, min_length=2, max_length=255)

    model_config = ConfigDict(populate_by_name=True)


class SimulatorSkillOption(BaseModel):
    id: UUID
    name: str
    category: str
    evidence_present: bool = Field(alias="evidencePresent")
    current_level: str | None = Field(default=None, alias="currentLevel")
    target_requirement: bool = Field(default=False, alias="targetRequirement")

    model_config = ConfigDict(populate_by_name=True)


class SimulatorOptionsResponse(BaseModel):
    target_career: str = Field(alias="targetCareer")
    target_career_id: UUID = Field(alias="targetCareerId")
    skills: list[SimulatorSkillOption]
    careers: list[str] = Field(default_factory=list)

    model_config = ConfigDict(populate_by_name=True)


class SimulatorScenarioCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    target_career: str = Field(alias="targetCareer", min_length=2, max_length=255)
    hypothetical_skills: list[str] = Field(default_factory=list, alias="hypotheticalSkills", max_length=20)
    hypothetical_skill_levels: dict[str, str] = Field(default_factory=dict, alias="hypotheticalSkillLevels")
    horizon_months: int = Field(default=6, alias="horizonMonths", ge=1, le=24)
    experience_months: int = Field(default=0, alias="experienceMonths", ge=0, le=24)

    model_config = ConfigDict(populate_by_name=True)


class SimulatorMetric(BaseModel):
    baseline: float
    scenario: float
    change: float
    explanation: str


class SimulatorGap(BaseModel):
    skill: str
    current_level: str | None = Field(default=None, alias="currentLevel")
    evidence_present: bool = Field(alias="evidencePresent")
    gap: float | None = None
    priority: str
    rationale: str

    model_config = ConfigDict(populate_by_name=True)


class CompensationEstimate(BaseModel):
    available: bool
    currency: str
    symbol: str
    label: str
    message: str
    source: str | None = None


class StudyPlan(BaseModel):
    total_hours: int = Field(alias="totalHours")
    hours_per_week: float = Field(alias="hoursPerWeek")
    rating: str
    message: str

    model_config = ConfigDict(populate_by_name=True)


class SimulatorResponse(BaseModel):
    target_career: str = Field(alias="targetCareer")
    target_career_id: UUID = Field(alias="targetCareerId")
    experience_months: int = Field(default=0, alias="experienceMonths")
    study_plan: StudyPlan = Field(alias="studyPlan")
    location: str | None
    country_code: str | None = Field(alias="countryCode")
    horizon_months: int = Field(alias="horizonMonths")
    hypothetical_skills: list[str] = Field(alias="hypotheticalSkills")
    hypothetical_skill_levels: dict[str, str] = Field(default_factory=dict, alias="hypotheticalSkillLevels")
    ignored_skills: list[str] = Field(default_factory=list, alias="ignoredSkills")
    baseline_readiness: float = Field(alias="baselineReadiness")
    projected_readiness: float = Field(alias="projectedReadiness")
    readiness_improvement: float = Field(alias="readinessImprovement")
    skill_gap_reduction: int = Field(alias="skillGapReduction")
    evidence_gap_reduction: int = Field(alias="evidenceGapReduction")
    proficiency_gap_reduction: float = Field(alias="proficiencyGapReduction")
    market_alignment: SimulatorMetric = Field(alias="marketAlignment")
    career_fit: SimulatorMetric = Field(alias="careerFit")
    compensation: CompensationEstimate
    addressed_skills: list[str] = Field(default_factory=list, alias="addressedSkills")
    preserved_skills: list[str] = Field(default_factory=list, alias="preservedSkills")
    remaining_skill_gaps: list[SimulatorGap] = Field(default_factory=list, alias="remainingSkillGaps")
    assumptions: list[str] = Field(default_factory=list)
    impact_explanation: list[str] = Field(default_factory=list, alias="impactExplanation")
    readiness_source: str = Field(default="career_readiness_engine", alias="readinessSource")
    methodology: str
    limitations: list[str]

    model_config = ConfigDict(populate_by_name=True)


class SimulatorScenarioResponse(BaseModel):
    id: UUID
    name: str
    target_career: str = Field(alias="targetCareer")
    target_career_id: UUID = Field(alias="targetCareerId")
    hypothetical_skills: list[str] = Field(alias="hypotheticalSkills")
    hypothetical_skill_levels: dict[str, str] = Field(default_factory=dict, alias="hypotheticalSkillLevels")
    horizon_months: int = Field(alias="horizonMonths")
    experience_months: int = Field(default=0, alias="experienceMonths")
    # The result as it was calculated when the scenario was saved.
    result: SimulatorResponse | None = None
    created_at: datetime = Field(alias="createdAt")
    updated_at: datetime = Field(alias="updatedAt")

    model_config = ConfigDict(populate_by_name=True)


class SimulatorScenariosResponse(BaseModel):
    scenarios: list[SimulatorScenarioResponse]
