"""Point-in-time career readiness snapshots."""

from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from uuid import UUID
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Numeric, String, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import ModelBase

if TYPE_CHECKING:
    from app.models.career import Career
    from app.models.individual import IndividualProfile


class CareerReadinessSnapshot(ModelBase):
    __tablename__ = "career_readiness_snapshots"
    __table_args__ = (
        CheckConstraint(
            "overall_score >= 0 AND overall_score <= 100",
            name="ck_career_readiness_snapshots_score_range",
        ),
    )

    profile_id: Mapped[UUID] = mapped_column(
        ForeignKey("individual_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    career_id: Mapped[UUID] = mapped_column(
        ForeignKey("careers.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    overall_score: Mapped[Decimal | None] = mapped_column(Numeric(5, 2), nullable=True)
    # Average level, out of 100, in the skills the career uses.
    skill_level: Mapped[Decimal | None] = mapped_column(Numeric(5, 2), nullable=True)
    skill_gaps: Mapped[list | None] = mapped_column(JSONB, nullable=True)
    model_version: Mapped[str | None] = mapped_column(String(100), nullable=True)
    captured_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    profile: Mapped[IndividualProfile] = relationship(back_populates="readiness_snapshots")
    career: Mapped[Career] = relationship(back_populates="readiness_snapshots")
