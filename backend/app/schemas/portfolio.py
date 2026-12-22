"""Portfolio editing and public page schemas."""

from __future__ import annotations

import re
from datetime import datetime
from typing import Annotated
from urllib.parse import urlsplit
from uuid import UUID

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints

_SLUG_PATTERN = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


def _valid_slug(value: str) -> str:
    slug = value.strip().lower()
    if not 3 <= len(slug) <= 60 or _SLUG_PATTERN.fullmatch(slug) is None:
        raise ValueError("Use 3 to 60 letters, numbers and single hyphens for the page address")
    return slug


def _web_url(value: str) -> str:
    """Allow only web links, so that a saved link can never run script."""

    url = value.strip()
    try:
        parts = urlsplit(url)
        is_web_link = parts.scheme in ("http", "https") and bool(parts.hostname)
    except ValueError:
        is_web_link = False
    if not is_web_link or re.search(r"[\s<>\"]", url):
        raise ValueError("Enter a full link that starts with http:// or https://")
    return url


Slug = Annotated[str, AfterValidator(_valid_slug)]
WebUrl = Annotated[str, Field(max_length=2048), AfterValidator(_web_url)]
Tag = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]


class _PortfolioModel(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class PortfolioSection(_PortfolioModel):
    title: str = Field(default="", max_length=150)
    body: str = Field(default="", max_length=5000)


class PortfolioProjectUpdateRequest(_PortfolioModel):
    """Partial update: only the fields that are sent change.

    ``null`` clears optional text; required fields reject it.
    """

    title: Title = ""
    description: str | None = Field(default=None, max_length=1000)
    content: str | None = Field(default=None, max_length=20000)
    outcomes: str | None = Field(default=None, max_length=5000)
    category: str | None = Field(default=None, max_length=100)
    role: str | None = Field(default=None, max_length=150)
    date_label: str | None = Field(default=None, alias="dateLabel", max_length=100)
    url: WebUrl | None = None
    repository_url: WebUrl | None = Field(default=None, alias="repositoryUrl")
    skills: list[Tag] = Field(default_factory=list, max_length=30)
    image_urls: list[WebUrl] = Field(default_factory=list, alias="imageUrls", max_length=6)
    extra_sections: list[PortfolioSection] = Field(default_factory=list, alias="extraSections", max_length=10)
    is_public: bool = Field(default=False, alias="isPublic")


class PortfolioProjectCreateRequest(PortfolioProjectUpdateRequest):
    title: Title


class PublicProjectResponse(_PortfolioModel):
    id: UUID
    title: str
    description: str | None = None
    content: str | None = None
    outcomes: str | None = None
    category: str | None = None
    role: str | None = None
    date_label: str | None = Field(default=None, alias="dateLabel")
    url: str | None = None
    repository_url: str | None = Field(default=None, alias="repositoryUrl")
    skills: list[str] = Field(default_factory=list)
    image_urls: list[str] = Field(default_factory=list, alias="imageUrls")
    extra_sections: list[PortfolioSection] = Field(default_factory=list, alias="extraSections")


class PortfolioProjectResponse(PublicProjectResponse):
    is_public: bool = Field(alias="isPublic")
    updated_at: datetime = Field(alias="updatedAt")


class PortfolioUpdateRequest(_PortfolioModel):
    slug: Slug | None = None
    headline: str | None = Field(default=None, max_length=255)
    bio: str | None = Field(default=None, max_length=3000)


class PublicCertificationResponse(_PortfolioModel):
    name: str
    issuer: str


class PublicPortfolioResponse(_PortfolioModel):
    """Everything a visitor can see. Contact details are deliberately absent."""

    name: str
    headline: str | None = None
    bio: str | None = None
    skills: list[str]
    certifications: list[PublicCertificationResponse]
    projects: list[PublicProjectResponse]


class PortfolioResponse(_PortfolioModel):
    slug: str
    headline: str | None = None
    bio: str | None = None
    is_published: bool = Field(alias="isPublished")
    published_at: datetime | None = Field(default=None, alias="publishedAt")
    projects: list[PortfolioProjectResponse]
    preview: PublicPortfolioResponse
