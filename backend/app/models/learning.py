"""Learning catalog and recommendation records."""

from __future__ import annotations

from uuid import UUID
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import ModelBase

if TYPE_CHECKING:
    from app.models.career import Career
    from app.models.individual import IndividualProfile, Skill


class LearningItem(ModelBase):
    __tablename__ = "learning_items"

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
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    provider: Mapped[str | None] = mapped_column(String(255), nullable=True)
    item_type: Mapped[str] = mapped_column(String(50), nullable=False)
    url: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    difficulty: Mapped[str | None] = mapped_column(String(50), nullable=True)
    estimated_hours: Mapped[int | None] = mapped_column(Integer, nullable=True)

    career: Mapped[Career | None] = relationship(back_populates="learning_items")
    skill: Mapped[Skill | None] = relationship()
    recommendations: Mapped[list[Recommendation]] = relationship(back_populates="learning_item")


class Recommendation(ModelBase):
    __tablename__ = "recommendations"

    profile_id: Mapped[UUID] = mapped_column(
        ForeignKey("individual_profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    career_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("careers.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    learning_item_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("learning_items.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    target_skill_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("skills.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    recommendation_type: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    rationale: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="open", nullable=False)
    priority: Mapped[int | None] = mapped_column(Integer, nullable=True)

    profile: Mapped[IndividualProfile] = relationship(back_populates="recommendations")
    career: Mapped[Career | None] = relationship(back_populates="recommendations")
    learning_item: Mapped[LearningItem | None] = relationship(back_populates="recommendations")
    target_skill: Mapped[Skill | None] = relationship()
