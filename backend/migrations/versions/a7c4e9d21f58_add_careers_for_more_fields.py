"""add careers for more fields of study

Additive only: new career domains, skills, careers and requirements. Existing rows
are not changed.

Revision ID: a7c4e9d21f58
Revises: f6b2d8a40c17
"""

from json import dumps
from typing import Sequence, Union
from uuid import NAMESPACE_URL, uuid5

from alembic import op
import sqlalchemy as sa

from app.services.career.broad_reference_data import BROAD_CAREERS, BROAD_DOMAINS, BROAD_SKILLS
from app.services.nlp.skill_extractor import skill_slug


revision: str = "a7c4e9d21f58"
down_revision: Union[str, None] = "f6b2d8a40c17"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _id(kind: str, value: str):
    return uuid5(NAMESPACE_URL, f"glide:career-reference:{kind}:{value}")


def upgrade() -> None:
    bind = op.get_bind()
    for name, slug, description in BROAD_DOMAINS:
        bind.execute(
            sa.text(
                """INSERT INTO career_domains (id, created_at, updated_at, name, slug, description)
                   VALUES (:id, now(), now(), :name, :slug, :description) ON CONFLICT DO NOTHING"""
            ),
            {"id": _id("domain", slug), "name": name, "slug": slug, "description": description},
        )
    for skill in BROAD_SKILLS:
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
    for career in BROAD_CAREERS:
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


def downgrade() -> None:
    # Fails on purpose, without changing anything, if someone has chosen one of these
    # careers or domains. The skills stay, because profiles may refer to them.
    bind = op.get_bind()
    bind.execute(
        sa.text("DELETE FROM careers WHERE id = ANY(:ids)"),
        {"ids": [_id("career", career.slug) for career in BROAD_CAREERS]},
    )
    bind.execute(
        sa.text("DELETE FROM career_domains WHERE id = ANY(:ids)"),
        {"ids": [_id("domain", slug) for _, slug, _ in BROAD_DOMAINS]},
    )
