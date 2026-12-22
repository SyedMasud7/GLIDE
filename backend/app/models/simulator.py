"""Account-scoped saved career simulator scenarios."""

from __future__ import annotations

from uuid import UUID

from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import ModelBase


class SimulatorScenario(ModelBase):
    """Persisted what-if inputs, never profile evidence or verified skills."""

    __tablename__ = "simulator_scenarios"

    account_id: Mapped[UUID] = mapped_column(
        ForeignKey("individual_accounts.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    target_career_id: Mapped[UUID] = mapped_column(
        ForeignKey("careers.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    horizon_months: Mapped[int] = mapped_column(Integer, nullable=False)
    hypothetical_skill_ids: Mapped[list] = mapped_column(JSONB, nullable=False, default=list)
    hypothetical_skill_levels: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)

    experience_months: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    # What the simulation returned when it was saved.
    result: Mapped[dict | None] = mapped_column(JSONB, nullable=True)

    account = relationship("IndividualAccount", back_populates="simulator_scenarios")
    target_career = relationship("Career")
