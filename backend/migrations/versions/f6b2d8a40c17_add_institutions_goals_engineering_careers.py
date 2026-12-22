"""add institutions, goals and engineering careers

Additive only: new tables and new reference rows. Existing rows are not changed.

Revision ID: f6b2d8a40c17
Revises: e5c1a7d93b42
"""

from json import dumps
from typing import Sequence, Union
from uuid import NAMESPACE_URL, uuid5

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from app.services.career.engineering_reference_data import ENGINEERING_CAREERS, ENGINEERING_SKILLS
from app.services.nlp.skill_extractor import skill_slug


revision: str = "f6b2d8a40c17"
down_revision: Union[str, None] = "e5c1a7d93b42"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _id(kind: str, value: str):
    return uuid5(NAMESPACE_URL, f"glide:career-reference:{kind}:{value}")


def _base_columns() -> list[sa.Column]:
    return [
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    ]


def _create_tables() -> None:
    op.create_table(
        "individual_goals",
        sa.Column("profile_id", sa.UUID(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), server_default="", nullable=False),
        sa.Column("target_date", sa.Date(), nullable=False),
        sa.Column("status", sa.String(length=20), server_default="active", nullable=False),
        sa.Column(
            "milestones",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        *_base_columns(),
        sa.ForeignKeyConstraint(["profile_id"], ["individual_profiles.id"], ondelete="CASCADE"),
    )
    op.create_index(op.f("ix_individual_goals_profile_id"), "individual_goals", ["profile_id"])
    op.create_table(
        "institutions",
        sa.Column("profile_id", sa.UUID(), nullable=False),
        sa.Column("short_name", sa.String(length=30), nullable=True),
        sa.Column("approximate_students", sa.Integer(), nullable=False),
        *_base_columns(),
        sa.ForeignKeyConstraint(["profile_id"], ["organisation_profiles.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("profile_id"),
    )
    op.create_table(
        "institution_programmes",
        sa.Column("institution_id", sa.UUID(), nullable=False),
        sa.Column("name", sa.String(length=150), nullable=False),
        sa.Column("code", sa.String(length=20), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        *_base_columns(),
        sa.ForeignKeyConstraint(["institution_id"], ["institutions.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("institution_id", "name", name="uq_institution_programmes_name"),
        sa.UniqueConstraint("institution_id", "code", name="uq_institution_programmes_code"),
    )
    op.create_table(
        "institution_programme_careers",
        sa.Column("programme_id", sa.UUID(), nullable=False),
        sa.Column("career_id", sa.UUID(), nullable=False),
        sa.ForeignKeyConstraint(["programme_id"], ["institution_programmes.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["career_id"], ["careers.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("programme_id", "career_id"),
    )
    op.create_table(
        "institution_cohorts",
        sa.Column("programme_id", sa.UUID(), nullable=False),
        sa.Column("year", sa.Integer(), nullable=False),
        sa.Column("student_count", sa.Integer(), nullable=False),
        sa.Column("count_source", sa.String(length=20), nullable=False),
        *_base_columns(),
        sa.ForeignKeyConstraint(["programme_id"], ["institution_programmes.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("programme_id", "year", name="uq_institution_cohorts_programme_year"),
        sa.CheckConstraint("year BETWEEN 1 AND 4", name="ck_institution_cohorts_year"),
        sa.CheckConstraint("student_count >= 0", name="ck_institution_cohorts_student_count"),
    )
    op.create_table(
        "institution_cohort_records",
        sa.Column("cohort_id", sa.UUID(), nullable=False),
        sa.Column("measure", sa.String(length=20), nullable=False),
        sa.Column("skill_id", sa.UUID(), nullable=True),
        sa.Column("students_assessed", sa.Integer(), nullable=False),
        sa.Column("students_meeting", sa.Integer(), nullable=False),
        sa.Column("average_level", sa.Float(), nullable=True),
        *_base_columns(),
        sa.ForeignKeyConstraint(["cohort_id"], ["institution_cohorts.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["skill_id"], ["skills.id"], ondelete="CASCADE"),
        sa.UniqueConstraint(
            "cohort_id",
            "measure",
            "skill_id",
            name="uq_institution_cohort_records_measure",
            postgresql_nulls_not_distinct=True,
        ),
        sa.CheckConstraint(
            "students_meeting BETWEEN 0 AND students_assessed",
            name="ck_institution_cohort_records_counts",
        ),
    )


def _add_reference_rows() -> None:
    bind = op.get_bind()
    for skill in ENGINEERING_SKILLS:
        # A resume may already have added the skill, so an existing row is reused as it is.
        bind.execute(
            sa.text(
                """INSERT INTO skills (id, created_at, updated_at, name, slug, category)
                   SELECT :id, now(), now(), CAST(:name AS varchar), CAST(:slug AS varchar), :category
                   WHERE NOT EXISTS (
                     SELECT 1 FROM skills WHERE lower(name) = lower(:name) OR slug = :slug)"""
            ),
            {
                "id": _id("skill", skill.name),
                "name": skill.name,
                "slug": skill_slug(skill.name),
                "category": skill.category,
            },
        )
    for career in ENGINEERING_CAREERS:
        bind.execute(
            sa.text(
                """INSERT INTO careers (id, created_at, updated_at, career_domain_id, name, slug,
                   description, subdomain, typical_experience_level, education_signals)
                   SELECT :id, now(), now(), id, :name, :slug, :description, :subdomain, :level,
                          CAST(:signals AS JSONB)
                   FROM career_domains WHERE slug = :domain_slug
                   ON CONFLICT DO NOTHING"""
            ),
            {
                "id": _id("career", career.slug),
                "name": career.name,
                "slug": career.slug,
                "description": career.description,
                "subdomain": career.subdomain,
                "level": career.typical_experience_level,
                "signals": dumps(career.education_signals),
                "domain_slug": career.domain_slug,
            },
        )
        for requirement in career.requirements:
            bind.execute(
                sa.text(
                    """INSERT INTO career_skill_requirements
                       (id, created_at, updated_at, career_id, skill_id, importance,
                        requirement_type, target_level, priority)
                       VALUES (:id, now(), now(),
                               (SELECT id FROM careers WHERE slug = :career_slug),
                               (SELECT id FROM skills WHERE lower(name) = lower(:skill)),
                               :importance, :requirement_type, :target_level, :priority)
                       ON CONFLICT (career_id, skill_id) DO NOTHING"""
                ),
                {
                    "id": _id("requirement", f"{career.slug}:{requirement.skill}"),
                    "career_slug": career.slug,
                    "skill": requirement.skill,
                    "importance": requirement.importance,
                    "requirement_type": requirement.requirement_type,
                    "target_level": requirement.target_level,
                    "priority": requirement.priority,
                },
            )


def upgrade() -> None:
    _create_tables()
    _add_reference_rows()


def downgrade() -> None:
    for table in (
        "institution_cohort_records",
        "institution_cohorts",
        "institution_programme_careers",
        "institution_programmes",
        "institutions",
        "individual_goals",
    ):
        op.drop_table(table)
    # Fails on purpose, without changing anything, if someone has chosen one of these careers.
    # The skills stay, because profiles may refer to them.
    op.get_bind().execute(
        sa.text("DELETE FROM careers WHERE id = ANY(:ids)"),
        {"ids": [_id("career", career.slug) for career in ENGINEERING_CAREERS]},
    )
