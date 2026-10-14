"""Typed individual profile request and response schemas."""

from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class EducationCreateRequest(BaseModel):
    institution: str = Field(min_length=1, max_length=255)
    degree: str | None = Field(default=None, max_length=150)
    field_of_study: str | None = Field(default=None, alias="fieldOfStudy", max_length=150)
    start_date: date | None = Field(default=None, alias="startDate")
    end_date: date | None = Field(default=None, alias="endDate")
    description: str | None = None

    model_config = ConfigDict(populate_by_name=True)


class EducationUpdateRequest(BaseModel):
    institution: str | None = Field(default=None, min_length=1, max_length=255)
    degree: str | None = Field(default=None, max_length=150)
    field_of_study: str | None = Field(default=None, alias="fieldOfStudy", max_length=150)
    start_date: date | None = Field(default=None, alias="startDate")
    end_date: date | None = Field(default=None, alias="endDate")
    description: str | None = None

    model_config = ConfigDict(populate_by_name=True)


class EducationResponse(BaseModel):
    id: UUID
    institution: str
    degree: str | None = None
    field_of_study: str | None = Field(default=None, alias="fieldOfStudy")
    start_date: date | None = Field(default=None, alias="startDate")
    end_date: date | None = Field(default=None, alias="endDate")
    description: str | None = None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class ExperienceCreateRequest(BaseModel):
    company_name: str = Field(alias="companyName", min_length=1, max_length=255)
    title: str = Field(min_length=1, max_length=255)
    location_id: UUID | None = Field(default=None, alias="locationId")
    start_date: date | None = Field(default=None, alias="startDate")
    end_date: date | None = Field(default=None, alias="endDate")
    is_current: bool = Field(default=False, alias="isCurrent")
    description: str | None = None

    model_config = ConfigDict(populate_by_name=True)


class ExperienceUpdateRequest(BaseModel):
    company_name: str | None = Field(default=None, alias="companyName", min_length=1, max_length=255)
    title: str | None = Field(default=None, min_length=1, max_length=255)
    location_id: UUID | None = Field(default=None, alias="locationId")
    start_date: date | None = Field(default=None, alias="startDate")
    end_date: date | None = Field(default=None, alias="endDate")
    is_current: bool | None = Field(default=None, alias="isCurrent")
    description: str | None = None

    model_config = ConfigDict(populate_by_name=True)


class ExperienceResponse(BaseModel):
    id: UUID
    company_name: str = Field(alias="companyName")
    title: str
    location_id: UUID | None = Field(default=None, alias="locationId")
    start_date: date | None = Field(default=None, alias="startDate")
    end_date: date | None = Field(default=None, alias="endDate")
    is_current: bool = Field(alias="isCurrent")
    description: str | None = None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class SkillAssociationCreateRequest(BaseModel):
    skill_id: UUID | None = Field(default=None, alias="skillId")
    name: str | None = Field(default=None, min_length=1, max_length=150)
    proficiency_level: str | None = Field(default=None, alias="proficiencyLevel", max_length=50)
    years_experience: int | None = Field(default=None, alias="yearsExperience", ge=0)
    source: str | None = Field(default=None, max_length=100)

    model_config = ConfigDict(populate_by_name=True)

    @model_validator(mode="after")
    def require_skill_reference(self) -> "SkillAssociationCreateRequest":
        if self.skill_id is None and not self.name:
            raise ValueError("Provide skillId or name")
        return self


class SkillAssociationUpdateRequest(BaseModel):
    proficiency_level: str | None = Field(default=None, alias="proficiencyLevel", max_length=50)
    years_experience: int | None = Field(default=None, alias="yearsExperience", ge=0)
    source: str | None = Field(default=None, max_length=100)

    model_config = ConfigDict(populate_by_name=True)


class SkillResponse(BaseModel):
    id: UUID
    skill_id: UUID = Field(alias="skillId")
    name: str
    proficiency_level: str | None = Field(default=None, alias="proficiencyLevel")
    years_experience: int | None = Field(default=None, alias="yearsExperience")
    source: str | None = None
    category: str = "Other"
    confidence: float | None = None
    evidence: str | None = None

    model_config = ConfigDict(populate_by_name=True)


class CertificationAssociationCreateRequest(BaseModel):
    certification_id: UUID | None = Field(default=None, alias="certificationId")
    name: str | None = Field(default=None, min_length=1, max_length=255)
    issuer: str | None = Field(default=None, min_length=1, max_length=255)
    credential_id: str | None = Field(default=None, alias="credentialId", max_length=255)
    issued_at: date | None = Field(default=None, alias="issuedAt")
    expires_at: date | None = Field(default=None, alias="expiresAt")

    model_config = ConfigDict(populate_by_name=True)

    @model_validator(mode="after")
    def require_certification_reference(self) -> "CertificationAssociationCreateRequest":
        if self.certification_id is None and not (self.name and self.issuer):
            raise ValueError("Provide certificationId or both name and issuer")
        return self


class CertificationAssociationUpdateRequest(BaseModel):
    credential_id: str | None = Field(default=None, alias="credentialId", max_length=255)
    issued_at: date | None = Field(default=None, alias="issuedAt")
    expires_at: date | None = Field(default=None, alias="expiresAt")

    model_config = ConfigDict(populate_by_name=True)


class CertificationResponse(BaseModel):
    id: UUID
    certification_id: UUID = Field(alias="certificationId")
    name: str
    issuer: str
    credential_id: str | None = Field(default=None, alias="credentialId")
    issued_at: date | None = Field(default=None, alias="issuedAt")
    expires_at: date | None = Field(default=None, alias="expiresAt")

    model_config = ConfigDict(populate_by_name=True)


class CareerTargetUpsertRequest(BaseModel):
    career_id: UUID = Field(alias="careerId")
    priority: int = Field(default=1, ge=1)
    status: str = Field(default="active", min_length=1, max_length=50)
    target_date: date | None = Field(default=None, alias="targetDate")

    model_config = ConfigDict(populate_by_name=True)


class CareerTargetResponse(BaseModel):
    id: UUID
    career_id: UUID = Field(alias="careerId")
    career_name: str | None = Field(default=None, alias="careerName")
    priority: int
    status: str
    target_date: date | None = Field(default=None, alias="targetDate")

    model_config = ConfigDict(populate_by_name=True)


class LocationUpdateRequest(BaseModel):
    location: str = Field(min_length=1, max_length=255)


class IndividualProfileUpdateRequest(BaseModel):
    first_name: str | None = Field(default=None, alias="firstName", min_length=1, max_length=100)
    last_name: str | None = Field(default=None, alias="lastName", min_length=1, max_length=100)
    phone: str | None = Field(default=None, max_length=32)
    headline: str | None = Field(default=None, max_length=255)
    interests: list[str] | None = Field(default=None, max_length=50)
    career_domain_id: UUID | None = Field(default=None, alias="careerDomainId")
    career_domain: str | None = Field(default=None, alias="careerDomain", max_length=150)
    target_career: str | None = Field(default=None, alias="targetCareer", max_length=255)

    model_config = ConfigDict(populate_by_name=True)


class IndividualProfileResponse(BaseModel):
    id: UUID
    first_name: str = Field(alias="firstName")
    last_name: str = Field(alias="lastName")
    phone: str | None = None
    headline: str | None = None
    resume_processed: bool = Field(default=False, alias="resumeProcessed")
    interests: list[str] = Field(default_factory=list)
    career_domain_id: UUID | None = Field(default=None, alias="careerDomainId")
    career_domain: str | None = Field(default=None, alias="careerDomain")
    location_id: UUID | None = Field(default=None, alias="locationId")
    location: str | None = None
    target_career_id: UUID | None = Field(default=None, alias="targetCareerId")
    target_career: str | None = Field(default=None, alias="targetCareer")
    education: list[EducationResponse] = Field(default_factory=list)
    experience: list[ExperienceResponse] = Field(default_factory=list)
    skills: list[SkillResponse] = Field(default_factory=list)
    certifications: list[CertificationResponse] = Field(default_factory=list)
    career_targets: list[CareerTargetResponse] = Field(default_factory=list, alias="careerTargets")

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class ProfileMutationResponse(BaseModel):
    success: bool = True
    profile: IndividualProfileResponse | None = None
