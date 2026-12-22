"""Typed Pass 7 recommendation response and lifecycle schemas."""

from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.learning import CourseResponse

RecommendationStatus = Literal["recommended", "saved", "started", "completed", "dismissed"]


class RecommendationStatusUpdateRequest(BaseModel):
    status: RecommendationStatus


class RecommendationResponse(BaseModel):
    id: UUID
    type: str
    title: str
    description: str
    priority: str
    status: RecommendationStatus
    target_career: str = Field(alias="targetCareer")
    target_career_id: UUID = Field(alias="targetCareerId")
    domain: str
    related_skills: list[str] = Field(default_factory=list, alias="relatedSkills")
    reason: str
    impact: str
    is_simulation: bool = Field(default=False, alias="isSimulation")
    is_reference_data: bool = Field(default=True, alias="isReferenceData")
    stage: str | None = None
    estimated_hours: int | None = Field(default=None, alias="estimatedHours")
    difficulty: str | None = None
    provider: str | None = None
    source_url: str | None = Field(default=None, alias="sourceUrl")
    source: str | None = None
    retrieved_at: str | None = Field(default=None, alias="retrievedAt")
    freshness: str | None = None
    verified: bool = False
    price: float | None = None
    currency: str | None = None
    prerequisites: list[str] = Field(default_factory=list)
    exam_status: str | None = Field(default=None, alias="examStatus")
    level: str | None = None
    match_score: float | None = Field(default=None, alias="matchScore")
    category: str | None = None
    expected_outcome: str | None = Field(default=None, alias="expectedOutcome")
    courses: list[CourseResponse] = Field(default_factory=list)

    model_config = ConfigDict(populate_by_name=True)


class RecommendationListResponse(BaseModel):
    recommendations: list[RecommendationResponse]
    target_career: str = Field(alias="targetCareer")
    target_career_id: UUID = Field(alias="targetCareerId")
    readiness_score: float = Field(alias="readinessScore")
    methodology: str

    model_config = ConfigDict(populate_by_name=True)


class PathwayStageResponse(BaseModel):
    key: str
    title: str
    objectives: list[str]
    target_skills: list[str] = Field(default_factory=list, alias="targetSkills")
    milestones: list[str]
    recommended_learning: list[str] = Field(default_factory=list, alias="recommendedLearning")
    recommended_projects: list[str] = Field(default_factory=list, alias="recommendedProjects")
    recommended_certifications: list[str] = Field(default_factory=list, alias="recommendedCertifications")
    completion_signals: list[str] = Field(default_factory=list, alias="completionSignals")

    model_config = ConfigDict(populate_by_name=True)


class CareerPathwayResponse(BaseModel):
    target_career: str = Field(alias="targetCareer")
    target_career_id: UUID = Field(alias="targetCareerId")
    domain: str
    current_readiness: float = Field(alias="currentReadiness")
    stages: list[PathwayStageResponse]
    methodology: str

    model_config = ConfigDict(populate_by_name=True)


class NextBestMoveResponse(BaseModel):
    moves: list[RecommendationResponse]
    target_career: str = Field(alias="targetCareer")
    target_career_id: UUID = Field(alias="targetCareerId")
    readiness_score: float = Field(alias="readinessScore")
    methodology: str

    model_config = ConfigDict(populate_by_name=True)
