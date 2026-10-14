"""add proficiency assumptions to simulator scenarios

Revision ID: d4b8e2f31a70
Revises: c7a2d9e14f61
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "d4b8e2f31a70"
down_revision: Union[str, None] = "c7a2d9e14f61"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "simulator_scenarios",
        sa.Column(
            "hypothetical_skill_levels",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'{}'::jsonb"),
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_column("simulator_scenarios", "hypothetical_skill_levels")
