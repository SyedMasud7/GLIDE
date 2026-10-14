"""Resume upload and NLP analysis response schemas."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ExtractedSkillResponse(BaseModel):
    canonical_skill: str = Field(alias="canonicalSkill")
    category: str
    confidence: float
    evidence: str

    model_config = ConfigDict(populate_by_name=True)


class ExtractedEducationResponse(BaseModel):
    degree: str | None = None
    field: str | None = None
    institution: str | None = None
    graduation_year: int | None = Field(default=None, alias="graduationYear")
    confidence: float

    model_config = ConfigDict(populate_by_name=True)


class ExtractedExperienceResponse(BaseModel):
    title: str | None = None
    organisation: str | None = None
    date_range: str | None = Field(default=None, alias="dateRange")
    responsibilities: list[str] = Field(default_factory=list)
    confidence: float

    model_config = ConfigDict(populate_by_name=True)


class ResumeAnalysisResponse(BaseModel):
    extracted_text: str | None = Field(default=None, alias="extractedText")
    sections: dict[str, str] = Field(default_factory=dict)
    character_count: int | None = Field(default=None, alias="characterCount")
    extracted_skills: list[str] = Field(default_factory=list, alias="extractedSkills")
    qualifications: list[str] = Field(default_factory=list)
    resume_insights: str | None = Field(default=None, alias="resumeInsights")
    skills: list[ExtractedSkillResponse] = Field(default_factory=list)
    education: list[ExtractedEducationResponse] = Field(default_factory=list)
    experience: list[ExtractedExperienceResponse] = Field(default_factory=list)
    summary: dict[str, object] = Field(default_factory=dict)

    model_config = ConfigDict(populate_by_name=True)


class ResumeAnalysisDetailResponse(BaseModel):
    success: bool = True
    resume_id: UUID = Field(alias="resumeId")
    status: str
    analysis_status: str = Field(alias="analysisStatus")
    analysis_version: str | None = Field(default=None, alias="analysisVersion")
    skills: list[ExtractedSkillResponse] = Field(default_factory=list)
    education: list[ExtractedEducationResponse] = Field(default_factory=list)
    experience: list[ExtractedExperienceResponse] = Field(default_factory=list)
    summary: dict[str, object] = Field(default_factory=dict)

    model_config = ConfigDict(populate_by_name=True)


class ResumeUploadResponse(BaseModel):
    success: bool = True
    resume_id: UUID = Field(alias="resumeId")
    file_name: str = Field(alias="fileName")
    content_type: str | None = Field(default=None, alias="contentType")
    file_size_bytes: int | None = Field(default=None, alias="fileSizeBytes")
    status: str
    analysis_status: str = Field(alias="analysisStatus")
    parsed_data: ResumeAnalysisResponse | None = Field(default=None, alias="parsedData")
    uploaded_at: datetime = Field(alias="uploadedAt")

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
