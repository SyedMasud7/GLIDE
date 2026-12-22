"""Career and reusable skill taxonomy models."""

from __future__ import annotations

from uuid import UUID
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import ModelBase

if TYPE_CHECKING:
    from app.models.analytics import CareerReadinessSnapshot
    from app.models.individual import CareerTarget, IndividualProfile, Skill, SkillGap
    from app.models.learning import LearningItem, Recommendation
    from app.models.market import MarketSignal


class CareerDomain(ModelBase):
    __tablename__ = "career_domains"

    name: Mapped[str] = mapped_column(String(150), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(180), unique=True, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    careers: Mapped[list[Career]] = relationship(back_populates="domain")
    individual_profiles: Mapped[list[IndividualProfile]] = relationship(back_populates="career_domain")
    market_signals: Mapped[list[MarketSignal]] = relationship(back_populates="career_domain")


class Career(ModelBase):
    __tablename__ = "careers"

    career_domain_id: Mapped[UUID] = mapped_column(
        ForeignKey("career_domains.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(280), unique=True, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    subdomain: Mapped[str | None] = mapped_column(String(150), nullable=True, index=True)
    typical_experience_level: Mapped[str | None] = mapped_column(String(50), nullable=True)
    education_signals: Mapped[dict | None] = mapped_column(JSONB, nullable=True)

    domain: Mapped[CareerDomain] = relationship(back_populates="careers")
    skill_requirements: Mapped[list[CareerSkillRequirement]] = relationship(
        back_populates="career",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    career_targets: Mapped[list[CareerTarget]] = relationship(back_populates="career")
    skill_gaps: Mapped[list[SkillGap]] = relationship(back_populates="career")
    learning_items: Mapped[list[LearningItem]] = relationship(back_populates="career")
    recommendations: Mapped[list[Recommendation]] = relationship(back_populates="career")
    readiness_snapshots: Mapped[list[CareerReadinessSnapshot]] = relationship(back_populates="career")
    market_signals: Mapped[list[MarketSignal]] = relationship(back_populates="career")


class CareerSkillRequirement(ModelBase):
    __tablename__ = "career_skill_requirements"
    __table_args__ = (
        UniqueConstraint("career_id", "skill_id", name="uq_career_skill_requirements_career_skill"),
    )

    career_id: Mapped[UUID] = mapped_column(
        ForeignKey("careers.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    skill_id: Mapped[UUID] = mapped_column(
        ForeignKey("skills.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    importance: Mapped[str | None] = mapped_column(String(50), nullable=True)
    requirement_type: Mapped[str] = mapped_column(
        String(30),
        default="required",
        server_default="required",
        nullable=False,
    )
    target_level: Mapped[str | None] = mapped_column(String(50), nullable=True)
    priority: Mapped[int | None] = mapped_column(Integer, nullable=True)

    career: Mapped[Career] = relationship(back_populates="skill_requirements")
    skill: Mapped[Skill] = relationship(back_populates="career_requirements")
