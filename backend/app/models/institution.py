"""Higher-education setup: programmes, year cohorts and aggregated results.

Nothing here identifies a student. Results are group totals only.
"""

from __future__ import annotations

from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import CheckConstraint, Column, Float, ForeignKey, Integer, String, Table, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.base import ModelBase

if TYPE_CHECKING:
    from app.models.career import Career
    from app.models.individual import Skill

programme_careers = Table(
    "institution_programme_careers",
    Base.metadata,
    Column("programme_id", ForeignKey("institution_programmes.id", ondelete="CASCADE"), primary_key=True),
    Column("career_id", ForeignKey("careers.id", ondelete="CASCADE"), primary_key=True),
)


class Institution(ModelBase):
    __tablename__ = "institutions"

    profile_id: Mapped[UUID] = mapped_column(
        ForeignKey("organisation_profiles.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    short_name: Mapped[str | None] = mapped_column(String(30), nullable=True)
    approximate_students: Mapped[int] = mapped_column(Integer, nullable=False)
    # Page where the institution publishes its placement results.
    placement_source_url: Mapped[str | None] = mapped_column(String(2048), nullable=True)

    programmes: Mapped[list[InstitutionProgramme]] = relationship(
        back_populates="institution",
        cascade="all, delete-orphan",
        order_by="InstitutionProgramme.position",
    )


class InstitutionProgramme(ModelBase):
    __tablename__ = "institution_programmes"
    __table_args__ = (
        UniqueConstraint("institution_id", "name", name="uq_institution_programmes_name"),
        UniqueConstraint("institution_id", "code", name="uq_institution_programmes_code"),
        CheckConstraint("duration_years BETWEEN 1 AND 5", name="ck_institution_programmes_duration"),
    )

    institution_id: Mapped[UUID] = mapped_column(
        ForeignKey("institutions.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    code: Mapped[str] = mapped_column(String(20), nullable=False)
    position: Mapped[int] = mapped_column(Integer, nullable=False)
    approved_seats: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # Length of the programme, from one to five years.
    duration_years: Mapped[int] = mapped_column(Integer, nullable=False, default=4, server_default="4")

    institution: Mapped[Institution] = relationship(back_populates="programmes")
    careers: Mapped[list[Career]] = relationship(secondary=programme_careers, order_by="Career.name")
    cohorts: Mapped[list[InstitutionCohort]] = relationship(
        back_populates="programme",
        cascade="all, delete-orphan",
        order_by="InstitutionCohort.year",
    )
    placements: Mapped[list[ProgrammePlacement]] = relationship(
        back_populates="programme",
        cascade="all, delete-orphan",
        order_by="ProgrammePlacement.academic_year.desc()",
    )


class InstitutionCohort(ModelBase):
    """One academic year of one programme."""

    __tablename__ = "institution_cohorts"
    __table_args__ = (
        UniqueConstraint("programme_id", "year", name="uq_institution_cohorts_programme_year"),
        CheckConstraint("year BETWEEN 1 AND 5", name="ck_institution_cohorts_year"),
        CheckConstraint("student_count >= 0", name="ck_institution_cohorts_student_count"),
    )

    programme_id: Mapped[UUID] = mapped_column(
        ForeignKey("institution_programmes.id", ondelete="CASCADE"), nullable=False
    )
    year: Mapped[int] = mapped_column(Integer, nullable=False)
    student_count: Mapped[int] = mapped_column(Integer, nullable=False)
    # "provided" by the institution, a share of the total by approved "seats", or an invented
    # "demonstration" share.
    count_source: Mapped[str] = mapped_column(String(20), nullable=False)

    programme: Mapped[InstitutionProgramme] = relationship(back_populates="cohorts")
    records: Mapped[list[CohortRecord]] = relationship(back_populates="cohort", cascade="all, delete-orphan")


class ProgrammePlacement(ModelBase):
    """Placement totals of one programme and academic year, as published by the institution."""

    __tablename__ = "institution_placements"
    __table_args__ = (
        UniqueConstraint("programme_id", "academic_year", name="uq_institution_placements_year"),
        CheckConstraint("placed BETWEEN 0 AND eligible", name="ck_institution_placements_counts"),
    )

    programme_id: Mapped[UUID] = mapped_column(
        ForeignKey("institution_programmes.id", ondelete="CASCADE"), nullable=False
    )
    academic_year: Mapped[str] = mapped_column(String(9), nullable=False)
    eligible: Mapped[int] = mapped_column(Integer, nullable=False)
    placed: Mapped[int] = mapped_column(Integer, nullable=False)
    offers: Mapped[int | None] = mapped_column(Integer, nullable=True)
    companies: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # Yearly pay in lakh rupees.
    highest_lakh: Mapped[float | None] = mapped_column(Float, nullable=True)
    median_lakh: Mapped[float | None] = mapped_column(Float, nullable=True)

    programme: Mapped[InstitutionProgramme] = relationship(back_populates="placements")


class CohortRecord(ModelBase):
    """Aggregated result for one cohort, supplied by the institution."""

    __tablename__ = "institution_cohort_records"
    __table_args__ = (
        UniqueConstraint(
            "cohort_id",
            "measure",
            "skill_id",
            name="uq_institution_cohort_records_measure",
            postgresql_nulls_not_distinct=True,
        ),
        CheckConstraint(
            "students_meeting BETWEEN 0 AND students_assessed",
            name="ck_institution_cohort_records_counts",
        ),
    )

    cohort_id: Mapped[UUID] = mapped_column(
        ForeignKey("institution_cohorts.id", ondelete="CASCADE"), nullable=False
    )
    measure: Mapped[str] = mapped_column(String(20), nullable=False)
    skill_id: Mapped[UUID | None] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), nullable=True)
    students_assessed: Mapped[int] = mapped_column(Integer, nullable=False)
    students_meeting: Mapped[int] = mapped_column(Integer, nullable=False)
    average_level: Mapped[float | None] = mapped_column(Float, nullable=True)

    cohort: Mapped[InstitutionCohort] = relationship(back_populates="records")
    skill: Mapped[Skill | None] = relationship()
