"""add market signal metadata and controlled reference data

Revision ID: e18f4c2a9b71
Revises: d7e3b91f204a
"""

from __future__ import annotations

from json import dumps
from typing import Sequence, Union
from uuid import NAMESPACE_URL, uuid5

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from app.services.career.reference_data import REFERENCE_CAREERS
from app.services.market.reference_data import (
    REFERENCE_LOCATIONS,
    REFERENCE_PERIOD_START,
    REFERENCE_SOURCE,
    reference_signal_seeds,
)


revision: str = "e18f4c2a9b71"
down_revision: Union[str, None] = "d7e3b91f204a"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _id(kind: str, value: str):
    return uuid5(NAMESPACE_URL, f"glide:market-reference:{kind}:{value}")


def _career_names_for_skill(skill_name: str) -> list[str]:
    return [
        career.name
        for career in REFERENCE_CAREERS
        if any(requirement.skill == skill_name for requirement in career.requirements)
    ]


def upgrade() -> None:
    op.add_column("market_signals", sa.Column("source_type", sa.String(length=50), server_default="reference", nullable=False))
    op.add_column("market_signals", sa.Column("trend_direction", sa.String(length=20), nullable=True))
    op.add_column("market_signals", sa.Column("confidence", sa.Float(), nullable=True))
    op.add_column("market_signals", sa.Column("is_simulation", sa.Boolean(), server_default=sa.true(), nullable=False))
    op.add_column("market_signals", sa.Column("horizon", sa.String(length=50), nullable=True))

    bind = op.get_bind()
    for location in REFERENCE_LOCATIONS:
        bind.execute(
            sa.text(
                """INSERT INTO locations
                   (id, created_at, updated_at, name, country_code, region)
                   VALUES (:id, now(), now(), :name, :country_code, :region)
                   ON CONFLICT (name, country_code) DO NOTHING"""
            ),
            {
                "id": _id("location", location.key),
                "name": location.name,
                "country_code": location.country_code,
                "region": location.region,
            },
        )

    career_by_slug = {career.slug: career for career in REFERENCE_CAREERS}
    for seed in reference_signal_seeds():
        location_id = bind.execute(
            sa.text("SELECT id FROM locations WHERE name = :name AND country_code = :country_code"),
            {
                "name": next(item.name for item in REFERENCE_LOCATIONS if item.key == seed.location_key),
                "country_code": next(item.country_code for item in REFERENCE_LOCATIONS if item.key == seed.location_key),
            },
        ).scalar_one()
        career_id = None
        domain_id = None
        if seed.career_slug:
            career_id = bind.execute(
                sa.text("SELECT id FROM careers WHERE slug = :slug"),
                {"slug": seed.career_slug},
            ).scalar_one_or_none()
        if seed.domain_slug:
            domain_id = bind.execute(
                sa.text("SELECT id FROM career_domains WHERE slug = :slug"),
                {"slug": seed.domain_slug},
            ).scalar_one_or_none()
        skill_id = None
        if seed.skill_name:
            skill_id = bind.execute(
                sa.text("SELECT id FROM skills WHERE lower(name) = lower(:name)"),
                {"name": seed.skill_name},
            ).scalar_one_or_none()
        related_career_slugs = []
        related_career_names = []
        if seed.signal_type == "future_skill" and seed.skill_name:
            related_career_names = _career_names_for_skill(seed.skill_name)
            related_career_slugs = [
                career.slug for career in REFERENCE_CAREERS if career.name in related_career_names
            ]
        career = career_by_slug.get(seed.career_slug or "")
        provenance = {
            "data_class": "reference_simulation",
            "domain_slug": seed.domain_slug or (career.domain_slug if career else None),
            "domain_name": next(
                (name for name, slug, _ in ((item.domain, item.domain_slug, item.description) for item in REFERENCE_CAREERS) if slug == seed.domain_slug),
                None,
            ),
            "related_careers": related_career_slugs,
            "related_career_names": related_career_names,
            "rationale": seed.rationale,
        }
        bind.execute(
            sa.text(
                """INSERT INTO market_signals
                   (id, created_at, updated_at, career_domain_id, career_id, skill_id,
                    location_id, signal_type, period_start, numeric_value, unit, source,
                    source_type, trend_direction, confidence, is_simulation, horizon, provenance)
                   VALUES (:id, now(), now(), :career_domain_id, :career_id, :skill_id,
                           :location_id, :signal_type, :period_start, :numeric_value, :unit, :source,
                           :source_type, :trend_direction, :confidence, :is_simulation, :horizon,
                           CAST(:provenance AS JSONB))"""
            ),
            {
                "id": _id(
                    "signal",
                    f"{seed.signal_type}:{seed.location_key}:{seed.career_slug or ''}:{seed.skill_name or ''}",
                ),
                "career_domain_id": domain_id,
                "career_id": career_id,
                "skill_id": skill_id,
                "location_id": location_id,
                "signal_type": seed.signal_type,
                "period_start": REFERENCE_PERIOD_START,
                "numeric_value": seed.numeric_value,
                "unit": "abstract_index_0_100",
                "source": REFERENCE_SOURCE,
                "source_type": "reference",
                "trend_direction": seed.trend_direction,
                "confidence": seed.confidence,
                "is_simulation": True,
                "horizon": seed.horizon,
                "provenance": dumps(provenance),
            },
        )


def downgrade() -> None:
    bind = op.get_bind()
    bind.execute(
        sa.text("DELETE FROM market_signals WHERE source = :source AND source_type = 'reference'"),
        {"source": REFERENCE_SOURCE},
    )
    bind.execute(
        sa.text(
            "DELETE FROM locations WHERE name = ANY(:names) AND country_code = ANY(:countries)"
        ),
        {
            "names": [location.name for location in REFERENCE_LOCATIONS],
            "countries": [location.country_code for location in REFERENCE_LOCATIONS],
        },
    )
    op.drop_column("market_signals", "horizon")
    op.drop_column("market_signals", "is_simulation")
    op.drop_column("market_signals", "confidence")
    op.drop_column("market_signals", "trend_direction")
    op.drop_column("market_signals", "source_type")
