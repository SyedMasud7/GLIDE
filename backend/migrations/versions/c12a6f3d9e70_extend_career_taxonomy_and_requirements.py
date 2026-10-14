"""extend career taxonomy and requirements

Revision ID: c12a6f3d9e70
Revises: 7f5e808eaf6f
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "c12a6f3d9e70"
down_revision: Union[str, None] = "7f5e808eaf6f"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("careers", sa.Column("subdomain", sa.String(length=150), nullable=True))
    op.add_column("careers", sa.Column("typical_experience_level", sa.String(length=50), nullable=True))
    op.add_column("careers", sa.Column("education_signals", postgresql.JSONB(astext_type=sa.Text()), nullable=True))
    op.create_index(op.f("ix_careers_subdomain"), "careers", ["subdomain"], unique=False)
    op.add_column(
        "career_skill_requirements",
        sa.Column("requirement_type", sa.String(length=30), server_default="required", nullable=False),
    )


def downgrade() -> None:
    op.drop_column("career_skill_requirements", "requirement_type")
    op.drop_index(op.f("ix_careers_subdomain"), table_name="careers")
    op.drop_column("careers", "education_signals")
    op.drop_column("careers", "typical_experience_level")
    op.drop_column("careers", "subdomain")
