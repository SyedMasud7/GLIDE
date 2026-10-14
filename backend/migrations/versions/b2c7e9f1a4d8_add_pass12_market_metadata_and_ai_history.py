"""add Pass 12 market provenance and AI career reference history

Revision ID: b2c7e9f1a4d8
Revises: a84c6d1e2f90
"""

from __future__ import annotations

from datetime import date
from json import dumps
from typing import Sequence, Union
from uuid import NAMESPACE_URL, uuid5

from alembic import op
import sqlalchemy as sa

from app.services.career.reference_data import REFERENCE_CAREERS, REFERENCE_SKILLS
from app.services.market.reference_data import (
    CAREER_BASE_INDEX,
    LOCATION_MULTIPLIERS,
    REFERENCE_LOCATIONS,
    REFERENCE_PERIOD_START,
    REFERENCE_SOURCE,
    SKILL_CATEGORY_BASE_INDEX,
)


revision: str = "b2c7e9f1a4d8"
down_revision: Union[str, None] = "a84c6d1e2f90"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

AI_CAREER_SLUGS = {
    "ai-ml-engineer", "machine-learning-engineer", "data-scientist",
    "generative-ai-engineer", "ai-automation-engineer", "nlp-engineer",
    "computer-vision-engineer", "ai-content-creator",
}
AI_SKILL_NAMES = {
    "Artificial Intelligence", "Deep Learning", "Neural Networks", "NLP",
    "Computer Vision", "Generative AI", "Prompt Engineering", "Automation",
    "MLOps", "Cloud Computing", "Jupyter Notebook", "LLMs", "Data Science",
    "Tableau",
}
HISTORY_END = date(2025, 12, 1)


def _id(kind: str, value: str):
    return uuid5(NAMESPACE_URL, f"glide:market-reference:{kind}:{value}")


def _month_start(value: date, months_ago: int) -> date:
    absolute = value.year * 12 + value.month - 1 - months_ago
    year, month_index = divmod(absolute, 12)
    return date(year, month_index + 1, 1)


def _insert_signal(bind, *, signal_id, career_id=None, domain_id=None, skill_id=None,
                   location_id, signal_type, period_start, numeric_value, trend):
    bind.execute(
        sa.text(
            """INSERT INTO market_signals
               (id, created_at, updated_at, career_domain_id, career_id, skill_id,
                location_id, signal_type, period_start, numeric_value, unit, source,
                source_type, trend_direction, confidence, is_simulation, horizon, provenance)
               VALUES (:id, now(), now(), :career_domain_id, :career_id, :skill_id,
                       :location_id, :signal_type, :period_start, :numeric_value, :unit, :source,
                       'reference', :trend_direction, :confidence, true, null, CAST(:provenance AS JSONB))
               ON CONFLICT (id) DO NOTHING"""
        ),
        {
            "id": signal_id,
            "career_domain_id": domain_id,
            "career_id": career_id,
            "skill_id": skill_id,
            "location_id": location_id,
            "signal_type": signal_type,
            "period_start": period_start,
            "numeric_value": numeric_value,
            "unit": "abstract_index_0_100",
            "source": REFERENCE_SOURCE,
            "trend_direction": trend,
            "confidence": 0.62 if signal_type == "role_demand" else 0.58,
            "provenance": dumps({
                "data_class": "reference_simulation",
                "pass": "12",
                "rationale": "Controlled reference history retained as fallback; not live labour-market data.",
            }),
        },
    )


def upgrade() -> None:
    op.add_column("market_signals", sa.Column("source_url", sa.String(length=2048), nullable=True))
    op.add_column("market_signals", sa.Column("external_id", sa.String(length=255), nullable=True))
    op.add_column("market_signals", sa.Column("retrieved_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("market_signals", sa.Column("freshness", sa.String(length=50), nullable=True))
    op.add_column("market_signals", sa.Column("employment_type", sa.String(length=100), nullable=True))
    op.add_column("market_signals", sa.Column("openings_count", sa.Integer(), nullable=True))

    bind = op.get_bind()
    for location in REFERENCE_LOCATIONS:
        bind.execute(
            sa.text(
                """UPDATE locations SET latitude = :latitude, longitude = :longitude, region = :region
                   WHERE name = :name AND country_code = :country_code"""
            ),
            {
                "latitude": location.latitude,
                "longitude": location.longitude,
                "region": location.region,
                "name": location.name,
                "country_code": location.country_code,
            },
        )

    careers = {item.slug: item for item in REFERENCE_CAREERS if item.slug in AI_CAREER_SLUGS}
    skills = {item.name: item for item in REFERENCE_SKILLS if item.name in AI_SKILL_NAMES}
    for location in REFERENCE_LOCATIONS:
        location_id = bind.execute(
            sa.text("SELECT id FROM locations WHERE name = :name AND country_code = :country_code"),
            {"name": location.name, "country_code": location.country_code},
        ).scalar_one()
        multiplier = LOCATION_MULTIPLIERS[location.key]
        for slug, career in careers.items():
            career_id, domain_id = bind.execute(
                sa.text("SELECT id, career_domain_id FROM careers WHERE slug = :slug"),
                {"slug": slug},
            ).one()
            base, trend = CAREER_BASE_INDEX.get(slug, (65, "flat"))
            current = round(min(99.0, max(1.0, base * multiplier)), 2)
            _insert_signal(
                bind,
                signal_id=_id("signal", f"role_demand:{location.key}:{slug}"),
                career_id=career_id, domain_id=domain_id, location_id=location_id,
                signal_type="role_demand", period_start=REFERENCE_PERIOD_START,
                numeric_value=current, trend=trend,
            )
            for months_ago in range(5, 0, -1):
                period = _month_start(HISTORY_END, months_ago - 1)
                change = 0.6 if trend == "up" else -0.6 if trend == "down" else 0.0
                historical = round(min(99.0, max(1.0, current - change * months_ago)), 2)
                _insert_signal(
                    bind,
                    signal_id=uuid5(NAMESPACE_URL, f"glide:market-forecast-history:role_demand:{location.key}:{slug}:{period}"),
                    career_id=career_id, domain_id=domain_id, location_id=location_id,
                    signal_type="role_demand", period_start=period,
                    numeric_value=historical, trend=trend,
                )
        for name, skill in skills.items():
            skill_id = bind.execute(sa.text("SELECT id FROM skills WHERE name = :name"), {"name": name}).scalar_one()
            base = SKILL_CATEGORY_BASE_INDEX.get(skill.category, 64)
            trend = "up" if base >= 70 else "flat"
            current = round(min(99.0, max(1.0, base * multiplier)), 2)
            _insert_signal(
                bind,
                signal_id=_id("signal", f"skill_demand:{location.key}:{name}"),
                skill_id=skill_id, location_id=location_id,
                signal_type="skill_demand", period_start=REFERENCE_PERIOD_START,
                numeric_value=current, trend=trend,
            )
            for months_ago in range(5, 0, -1):
                period = _month_start(HISTORY_END, months_ago - 1)
                change = 0.6 if trend == "up" else 0.0
                historical = round(min(99.0, max(1.0, current - change * months_ago)), 2)
                _insert_signal(
                    bind,
                    signal_id=uuid5(NAMESPACE_URL, f"glide:market-forecast-history:skill_demand:{location.key}:{name}:{period}"),
                    skill_id=skill_id, location_id=location_id,
                    signal_type="skill_demand", period_start=period,
                    numeric_value=historical, trend=trend,
                )


def downgrade() -> None:
    bind = op.get_bind()
    bind.execute(sa.text("DELETE FROM market_signals WHERE source = :source AND provenance->>'pass' = '12'"), {"source": REFERENCE_SOURCE})
    for column in ("openings_count", "employment_type", "freshness", "retrieved_at", "external_id", "source_url"):
        op.drop_column("market_signals", column)
