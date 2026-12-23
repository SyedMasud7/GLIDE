"""Typed career-intelligence response shapes."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class CareerContext(BaseModel):
    domain: str | None = None
    target_career: str | None = Field(default=None, alias="targetCareer")

    model_config = ConfigDict(populate_by_name=True)


class CareerScoreComponents(BaseModel):
    skill_match: float = Field(alias="skillMatch")
    education_alignment: float = Field(alias="educationAlignment")
    experience_alignment: float = Field(alias="experienceAlignment")
    interest_alignment: float = Field(alias="interestAlignment")
    target_alignment: float = Field(alias="targetAlignment")

    model_config = ConfigDict(populate_by_name=True)


class CareerRecommendationResponse(BaseModel):
    id: UUID
    role: str
    domain: str
    subdomain: str | None = None
    match_score: float = Field(alias="matchScore")
    components: CareerScoreComponents
    matched_skills: list[str] = Field(default_factory=list, alias="matchedSkills")
    missing_skills: list[str] = Field(default_factory=list, alias="missingSkills")
    reasons: list[str] = Field(default_factory=list)
    explanation: str
    career_description: str | None = Field(default=None, alias="careerDescription")

    model_config = ConfigDict(populate_by_name=True)


class CareerRecommendationsResponse(BaseModel):
    recommendations: list[CareerRecommendationResponse]


class CareerMatchResponse(CareerRecommendationResponse):
    typical_experience_level: str | None = Field(default=None, alias="typicalExperienceLevel")

    model_config = ConfigDict(populate_by_name=True)


class CareerSkillGapResponse(BaseModel):
    skill_id: UUID = Field(alias="skillId")
    skill: str
    category: str
    importance: str
    requirement_type: str = Field(alias="requirementType")
    current_level: str | None = Field(default=None, alias="currentLevel")
    evidence_present: bool = Field(default=False, alias="evidencePresent")
    target_level: str | None = Field(default=None, alias="targetLevel")
    gap: float | None = None
    priority: str
    rationale: str

    model_config = ConfigDict(populate_by_name=True)


class CareerSkillGapsResponse(BaseModel):
    career_id: UUID = Field(alias="careerId")
    career: str
    gaps: list[CareerSkillGapResponse]

    model_config = ConfigDict(populate_by_name=True)


class CareerReadinessComponents(BaseModel):
    required_skill_coverage: float = Field(alias="requiredSkillCoverage")
    proficiency: float
    education_alignment: float = Field(alias="educationAlignment")
    experience_alignment: float = Field(alias="experienceAlignment")
    evidence: float

    model_config = ConfigDict(populate_by_name=True)


class CareerReadinessResponse(BaseModel):
    career_id: UUID = Field(alias="careerId")
    career: str
    overall_score: float = Field(alias="overallScore")
    components: CareerReadinessComponents
    strengths: list[str] = Field(default_factory=list)
    major_blockers: list[str] = Field(default_factory=list, alias="majorBlockers")
    improvement_opportunities: list[str] = Field(default_factory=list, alias="improvementOpportunities")
    disclaimer: str = "This is a deterministic profile readiness estimate, not a hiring prediction."

    model_config = ConfigDict(populate_by_name=True)


class ReadinessHistoryPoint(BaseModel):
    captured_at: datetime = Field(alias="capturedAt")
    readiness: float
    skill_level: float | None = Field(default=None, alias="skillLevel")

    model_config = ConfigDict(populate_by_name=True)


class ReadinessHistoryResponse(BaseModel):
    career: str | None
    points: list[ReadinessHistoryPoint]


class SkillStrengthItem(BaseModel):
    skill: str
    level: str | None
    percent: float | None
    evidence: list[str]

    model_config = ConfigDict(from_attributes=True)


class SkillStrengthResponse(BaseModel):
    skills: list[SkillStrengthItem]
