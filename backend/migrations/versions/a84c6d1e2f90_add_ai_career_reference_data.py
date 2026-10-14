"""add AI and data career reference records

Revision ID: a84c6d1e2f90
Revises: f29a6c7d8e90
"""

from __future__ import annotations

from json import dumps
from typing import Sequence, Union
from uuid import NAMESPACE_URL, uuid5

from alembic import op
import sqlalchemy as sa

from app.services.career.reference_data import REFERENCE_CAREERS, REFERENCE_SKILLS


revision: str = "a84c6d1e2f90"
down_revision: Union[str, None] = "f29a6c7d8e90"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

AI_SKILL_NAMES = {
    "Artificial Intelligence",
    "Deep Learning",
    "Neural Networks",
    "NLP",
    "Computer Vision",
    "Generative AI",
    "Prompt Engineering",
    "Automation",
    "MLOps",
    "Cloud Computing",
    "Jupyter Notebook",
    "LLMs",
    "Data Science",
    "Tableau",
}
AI_CAREER_SLUGS = {
    "ai-ml-engineer",
    "machine-learning-engineer",
    "data-scientist",
    "generative-ai-engineer",
    "ai-automation-engineer",
    "nlp-engineer",
    "computer-vision-engineer",
    "ai-content-creator",
}


def _id(kind: str, value: str):
    return uuid5(NAMESPACE_URL, f"glide:career-reference:{kind}:{value}")


def upgrade() -> None:
    bind = op.get_bind()

    for item in REFERENCE_SKILLS:
        if item.name not in AI_SKILL_NAMES:
            continue
        bind.execute(
            sa.text(
                """INSERT INTO skills (id, created_at, updated_at, name, slug, category)
                   VALUES (:id, now(), now(), :name, :slug, :category)
                   ON CONFLICT (name) DO NOTHING"""
            ),
            {
                "id": _id("skill", item.name),
                "name": item.name,
                "slug": item.name.casefold().replace(" ", "-"),
                "category": item.category,
            },
        )

    for item in REFERENCE_CAREERS:
        if item.slug not in AI_CAREER_SLUGS:
            continue
        domain_id = bind.execute(
            sa.text("SELECT id FROM career_domains WHERE slug = :slug"),
            {"slug": item.domain_slug},
        ).scalar_one()
        bind.execute(
            sa.text(
                """INSERT INTO careers (id, created_at, updated_at, career_domain_id, name, slug,
                   description, subdomain, typical_experience_level, education_signals)
                   VALUES (:id, now(), now(), :domain_id, :name, :slug, :description, :subdomain,
                           :experience_level, CAST(:education_signals AS JSONB))
                   ON CONFLICT (slug) DO NOTHING"""
            ),
            {
                "id": _id("career", item.slug),
                "domain_id": domain_id,
                "name": item.name,
                "slug": item.slug,
                "description": item.description,
                "subdomain": item.subdomain,
                "experience_level": item.typical_experience_level,
                "education_signals": dumps(item.education_signals),
            },
        )
        career_id = bind.execute(
            sa.text("SELECT id FROM careers WHERE slug = :slug"),
            {"slug": item.slug},
        ).scalar_one()
        for requirement in item.requirements:
            skill_id = bind.execute(
                sa.text("SELECT id FROM skills WHERE lower(name) = lower(:name)"),
                {"name": requirement.skill},
            ).scalar_one()
            bind.execute(
                sa.text(
                    """INSERT INTO career_skill_requirements
                       (id, created_at, updated_at, career_id, skill_id, importance,
                        requirement_type, target_level, priority)
                       VALUES (:id, now(), now(), :career_id, :skill_id, :importance,
                               :requirement_type, :target_level, :priority)
                       ON CONFLICT (career_id, skill_id) DO UPDATE SET
                         importance = EXCLUDED.importance,
                         requirement_type = EXCLUDED.requirement_type,
                         target_level = EXCLUDED.target_level,
                         priority = EXCLUDED.priority,
                         updated_at = now()"""
                ),
                {
                    "id": _id("requirement", f"{item.slug}:{requirement.skill}"),
                    "career_id": career_id,
                    "skill_id": skill_id,
                    "importance": requirement.importance,
                    "requirement_type": requirement.requirement_type,
                    "target_level": requirement.target_level,
                    "priority": requirement.priority,
                },
            )


def downgrade() -> None:
    bind = op.get_bind()
    bind.execute(
        sa.text(
            """DELETE FROM career_skill_requirements
               WHERE career_id IN (SELECT id FROM careers WHERE slug = ANY(:slugs))"""
        ),
        {"slugs": list(AI_CAREER_SLUGS)},
    )
    bind.execute(sa.text("DELETE FROM careers WHERE slug = ANY(:slugs)"), {"slugs": list(AI_CAREER_SLUGS)})
    bind.execute(sa.text("DELETE FROM skills WHERE name = ANY(:names)"), {"names": list(AI_SKILL_NAMES)})
