"""Typed authentication request and safe response schemas."""

from enum import Enum
from re import fullmatch
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, SecretStr, field_validator


EMAIL_PATTERN = r"[^@\s]+@[^@\s]+\.[^@\s]+"


class IndividualAccountType(str, Enum):
    STUDENT = "student"
    GRADUATE = "graduate"
    PROFESSIONAL = "professional"


class OrganisationType(str, Enum):
    BUSINESS = "business"
    EMPLOYER = "employer"
    INSTITUTION = "institution"


class _EmailRequest(BaseModel):
    email: str = Field(min_length=3, max_length=320)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if fullmatch(EMAIL_PATTERN, normalized) is None:
            raise ValueError("Enter a valid email address")
        return normalized


class IndividualRegistrationRequest(_EmailRequest):
    password: SecretStr = Field(min_length=8, max_length=256)
    account_type: IndividualAccountType = Field(
        default=IndividualAccountType.STUDENT,
        alias="accountType",
    )
    first_name: str = Field(alias="firstName", min_length=1, max_length=100)
    last_name: str = Field(alias="lastName", min_length=1, max_length=100)
    headline: str | None = Field(default=None, max_length=255)

    model_config = ConfigDict(populate_by_name=True)


class IndividualLoginRequest(_EmailRequest):
    password: SecretStr = Field(min_length=1, max_length=256)


class IndividualProfileSummary(BaseModel):
    id: UUID
    first_name: str = Field(alias="firstName")
    last_name: str = Field(alias="lastName")
    headline: str | None = None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class IndividualUserResponse(BaseModel):
    id: UUID
    email: str
    account_type: IndividualAccountType = Field(alias="accountType")
    first_name: str | None = Field(default=None, alias="firstName")
    last_name: str | None = Field(default=None, alias="lastName")
    profile: IndividualProfileSummary | None = None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class IndividualAuthResponse(BaseModel):
    token: str
    token_type: str = Field(default="bearer", alias="tokenType")
    expires_in: int = Field(alias="expiresIn")
    user: IndividualUserResponse

    model_config = ConfigDict(populate_by_name=True)


class IndividualSessionResponse(BaseModel):
    user: IndividualUserResponse


class OrganisationRegistrationRequest(_EmailRequest):
    password: SecretStr = Field(min_length=8, max_length=256)
    organisation_type: OrganisationType = Field(
        default=OrganisationType.BUSINESS,
        alias="organisationType",
    )
    company_name: str = Field(alias="companyName", min_length=1, max_length=255)
    industry: str | None = Field(default=None, max_length=150)
    size: str | None = Field(default=None, max_length=50)

    model_config = ConfigDict(populate_by_name=True)


class OrganisationLoginRequest(_EmailRequest):
    password: SecretStr = Field(min_length=1, max_length=256)


class OrganisationProfileSummary(BaseModel):
    id: UUID
    company_name: str = Field(alias="companyName")
    industry: str | None = None
    size: str | None = None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class OrganisationUserResponse(BaseModel):
    id: UUID
    email: str
    organisation_type: OrganisationType = Field(alias="organisationType")
    company_name: str | None = Field(default=None, alias="companyName")
    profile: OrganisationProfileSummary | None = None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class OrganisationAuthResponse(BaseModel):
    token: str
    token_type: str = Field(default="bearer", alias="tokenType")
    expires_in: int = Field(alias="expiresIn")
    organisation: OrganisationUserResponse

    model_config = ConfigDict(populate_by_name=True)


class OrganisationSessionResponse(BaseModel):
    organisation: OrganisationUserResponse


class LogoutResponse(BaseModel):
    success: bool = True
