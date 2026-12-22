"""add placement results, readiness history and saved simulations

Additive only: one table and nullable or defaulted columns. Existing rows keep their values.

Revision ID: b8d5f0e36a79
Revises: a7c4e9d21f58
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "b8d5f0e36a79"
down_revision: Union[str, None] = "a7c4e9d21f58"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("career_readiness_snapshots", sa.Column("skill_level", sa.Numeric(5, 2), nullable=True))
    op.add_column(
        "simulator_scenarios",
        sa.Column("experience_months", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column(
        "simulator_scenarios",
        sa.Column("result", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
    )
    op.add_column("institutions", sa.Column("placement_source_url", sa.String(length=2048), nullable=True))
    op.add_column("institution_programmes", sa.Column("approved_seats", sa.Integer(), nullable=True))
    op.create_table(
        "institution_placements",
        sa.Column("programme_id", sa.UUID(), nullable=False),
        sa.Column("academic_year", sa.String(length=9), nullable=False),
        sa.Column("eligible", sa.Integer(), nullable=False),
        sa.Column("placed", sa.Integer(), nullable=False),
        sa.Column("offers", sa.Integer(), nullable=True),
        sa.Column("companies", sa.Integer(), nullable=True),
        sa.Column("highest_lakh", sa.Float(), nullable=True),
        sa.Column("median_lakh", sa.Float(), nullable=True),
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.ForeignKeyConstraint(["programme_id"], ["institution_programmes.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("programme_id", "academic_year", name="uq_institution_placements_year"),
        sa.CheckConstraint("placed BETWEEN 0 AND eligible", name="ck_institution_placements_counts"),
    )


def downgrade() -> None:
    op.drop_table("institution_placements")
    op.drop_column("institution_programmes", "approved_seats")
    op.drop_column("institutions", "placement_source_url")
    op.drop_column("simulator_scenarios", "result")
    op.drop_column("simulator_scenarios", "experience_months")
    op.drop_column("career_readiness_snapshots", "skill_level")
