"""Organisation account and profile models."""

from __future__ import annotations

from datetime import datetime
from uuid import UUID
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import ModelBase

if TYPE_CHECKING:
    from app.models.market import Location


class OrganisationAccount(ModelBase):
    __tablename__ = "organisation_accounts"

    email: Mapped[str] = mapped_column(String(320), unique=True, nullable=False)
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    organisation_type: Mapped[str] = mapped_column(
        String(30),
        default="business",
        server_default="business",
        nullable=False,
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    token_version: Mapped[int] = mapped_column(
        Integer,
        default=0,
        server_default="0",
        nullable=False,
    )
    last_logout_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    profile: Mapped[OrganisationProfile | None] = relationship(
        back_populates="account",
        uselist=False,
        cascade="all, delete-orphan",
    )


class OrganisationProfile(ModelBase):
    __tablename__ = "organisation_profiles"

    account_id: Mapped[UUID] = mapped_column(
        ForeignKey("organisation_accounts.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    company_name: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    industry: Mapped[str | None] = mapped_column(String(150), nullable=True)
    size: Mapped[str | None] = mapped_column(String(50), nullable=True)
    location_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("locations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    settings: Mapped[dict] = mapped_column(
        JSONB,
        default=dict,
        nullable=False,
    )

    account: Mapped[OrganisationAccount] = relationship(back_populates="profile")
    location: Mapped[Location | None] = relationship(back_populates="organisation_profiles")
