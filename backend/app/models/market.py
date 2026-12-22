"""Location and observed market signal models."""

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from uuid import UUID
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import ModelBase

if TYPE_CHECKING:
    from app.models.career import Career, CareerDomain
    from app.models.individual import Experience, IndividualProfile, Skill
    from app.models.organisation import OrganisationProfile


class Location(ModelBase):
    __tablename__ = "locations"
    __table_args__ = (UniqueConstraint("name", "country_code", name="uq_locations_name_country_code"),)

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    country_code: Mapped[str | None] = mapped_column(String(2), nullable=True)
    region: Mapped[str | None] = mapped_column(String(150), nullable=True)
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6), nullable=True)
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6), nullable=True)

    individual_profiles: Mapped[list[IndividualProfile]] = relationship(back_populates="location")
    experiences: Mapped[list[Experience]] = relationship(back_populates="location")
    organisation_profiles: Mapped[list[OrganisationProfile]] = relationship(back_populates="location")
    market_signals: Mapped[list[MarketSignal]] = relationship(back_populates="location")


class MarketSignal(ModelBase):
    __tablename__ = "market_signals"
    __table_args__ = (
        Index("ix_market_signals_period_start", "period_start"),
        Index(
            "ix_market_signals_domain_location_period",
            "career_domain_id",
            "location_id",
            "period_start",
        ),
    )

    career_domain_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("career_domains.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    career_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("careers.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    skill_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("skills.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    location_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("locations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    signal_type: Mapped[str] = mapped_column(String(100), nullable=False)
    period_start: Mapped[date] = mapped_column(Date, nullable=False)
    period_end: Mapped[date | None] = mapped_column(Date, nullable=True)
    numeric_value: Mapped[Decimal] = mapped_column(Numeric(18, 4), nullable=False)
    unit: Mapped[str | None] = mapped_column(String(50), nullable=True)
    source: Mapped[str | None] = mapped_column(String(255), nullable=True)
    source_url: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    external_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    retrieved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    freshness: Mapped[str | None] = mapped_column(String(50), nullable=True)
    employment_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    openings_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    source_type: Mapped[str] = mapped_column(
        String(50),
        default="reference",
        server_default="reference",
        nullable=False,
    )
    trend_direction: Mapped[str | None] = mapped_column(String(20), nullable=True)
    confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    is_simulation: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        server_default="true",
        nullable=False,
    )
    horizon: Mapped[str | None] = mapped_column(String(50), nullable=True)
    provenance: Mapped[dict | None] = mapped_column(JSONB, nullable=True)

    career_domain: Mapped[CareerDomain | None] = relationship(back_populates="market_signals")
    career: Mapped[Career | None] = relationship(back_populates="market_signals")
    skill: Mapped[Skill | None] = relationship(back_populates="market_signals")
    location: Mapped[Location | None] = relationship(back_populates="market_signals")
