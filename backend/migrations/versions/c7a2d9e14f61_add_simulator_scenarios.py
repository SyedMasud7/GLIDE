"""add account-scoped career simulator scenarios

Revision ID: c7a2d9e14f61
Revises: b2c7e9f1a4d8
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "c7a2d9e14f61"
down_revision: Union[str, None] = "b2c7e9f1a4d8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "simulator_scenarios",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("account_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("target_career_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("horizon_months", sa.Integer(), nullable=False),
        sa.Column("hypothetical_skill_ids", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.ForeignKeyConstraint(["account_id"], ["individual_accounts.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["target_career_id"], ["careers.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_simulator_scenarios_account_id",
        "simulator_scenarios",
        ["account_id"],
        unique=False,
    )
    op.create_index(
        "ix_simulator_scenarios_target_career_id",
        "simulator_scenarios",
        ["target_career_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_simulator_scenarios_target_career_id", table_name="simulator_scenarios")
    op.drop_index("ix_simulator_scenarios_account_id", table_name="simulator_scenarios")
    op.drop_table("simulator_scenarios")
