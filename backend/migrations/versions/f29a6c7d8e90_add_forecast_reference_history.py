"""add controlled monthly reference history for demand forecasting

Revision ID: f29a6c7d8e90
Revises: e18f4c2a9b71
"""

from __future__ import annotations

from datetime import date
from json import dumps
from typing import Sequence, Union
from uuid import NAMESPACE_URL, uuid5

from alembic import op
import sqlalchemy as sa

from app.services.market.reference_data import REFERENCE_LOCATIONS, reference_signal_seeds


revision: str = "f29a6c7d8e90"
down_revision: Union[str, None] = "e18f4c2a9b71"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

FORECAST_HISTORY_SOURCE = "GLIDE forecast reference history"
HISTORY_PERIODS = 5
HISTORY_END = date(2025, 12, 1)


def _id(value: str):
    return uuid5(NAMESPACE_URL, f"glide:market-forecast-history:{value}")


def _month_start(value: date, months_ago: int) -> date:
    absolute = value.year * 12 + value.month - 1 - months_ago
    year, month_index = divmod(absolute, 12)
    return date(year, month_index + 1, 1)


def _historical_value(current: float, trend: str, months_ago: int) -> float:
    # This is deliberately controlled simulation history, not an observed statistic.
    monthly_change = 0.6 if trend == "up" else -0.6 if trend == "down" else 0.0
    return round(min(99.0, max(1.0, current - monthly_change * months_ago)), 2)


def upgrade() -> None:
    bind = op.get_bind()
    for seed in reference_signal_seeds():
        if seed.signal_type not in {"role_demand", "skill_demand"}:
            continue
        location = next(item for item in REFERENCE_LOCATIONS if item.key == seed.location_key)
        location_id = bind.execute(
            sa.text("SELECT id FROM locations WHERE name = :name AND country_code = :country_code"),
            {"name": location.name, "country_code": location.country_code},
        ).scalar_one()
        career_id = None
        domain_id = None
        if seed.career_slug:
            career_id = bind.execute(
                sa.text("SELECT id FROM careers WHERE slug = :slug"),
                {"slug": seed.career_slug},
            ).scalar_one_or_none()
            domain_id = bind.execute(
                sa.text(
                    """SELECT career_domain_id FROM careers WHERE slug = :slug"""
                ),
                {"slug": seed.career_slug},
            ).scalar_one_or_none()
        skill_id = None
        if seed.skill_name:
            skill_id = bind.execute(
                sa.text("SELECT id FROM skills WHERE lower(name) = lower(:name)"),
                {"name": seed.skill_name},
            ).scalar_one_or_none()
        for months_ago in range(HISTORY_PERIODS, 0, -1):
            period_start = _month_start(HISTORY_END, months_ago - 1)
            provenance = {
                "data_class": "reference_simulation",
                "synthetic_reference_history": True,
                "history_role": "forecast_training",
                "rationale": (
                    "Controlled monthly reference history for local forecasting tests; "
                    "not observed labour-market data."
                ),
            }
            key = f"{seed.signal_type}:{seed.location_key}:{seed.career_slug or ''}:{seed.skill_name or ''}:{period_start}"
            bind.execute(
                sa.text(
                    """INSERT INTO market_signals
                       (id, created_at, updated_at, career_domain_id, career_id, skill_id,
                        location_id, signal_type, period_start, numeric_value, unit, source,
                        source_type, trend_direction, confidence, is_simulation, horizon, provenance)
                       VALUES (:id, now(), now(), :career_domain_id, :career_id, :skill_id,
                               :location_id, :signal_type, :period_start, :numeric_value, :unit, :source,
                               :source_type, :trend_direction, :confidence, :is_simulation, :horizon,
                               CAST(:provenance AS JSONB))
                       ON CONFLICT (id) DO NOTHING"""
                ),
                {
                    "id": _id(key),
                    "career_domain_id": domain_id,
                    "career_id": career_id,
                    "skill_id": skill_id,
                    "location_id": location_id,
                    "signal_type": seed.signal_type,
                    "period_start": period_start,
                    "numeric_value": _historical_value(seed.numeric_value, seed.trend_direction, months_ago),
                    "unit": "abstract_index_0_100",
                    "source": FORECAST_HISTORY_SOURCE,
                    "source_type": "reference",
                    "trend_direction": seed.trend_direction,
                    "confidence": seed.confidence,
                    "is_simulation": True,
                    "horizon": None,
                    "provenance": dumps(provenance),
                },
            )


def downgrade() -> None:
    op.get_bind().execute(
        sa.text("DELETE FROM market_signals WHERE source = :source"),
        {"source": FORECAST_HISTORY_SOURCE},
    )
