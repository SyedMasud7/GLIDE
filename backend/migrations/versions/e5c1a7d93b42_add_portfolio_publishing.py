"""add portfolio publishing

Additive only: one new table and new columns with safe defaults.

Revision ID: e5c1a7d93b42
Revises: d4b8e2f31a70
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "e5c1a7d93b42"
down_revision: Union[str, None] = "d4b8e2f31a70"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

EMPTY_LIST = sa.text("'[]'::jsonb")


def _json_list(name: str) -> sa.Column:
    return sa.Column(name, postgresql.JSONB(astext_type=sa.Text()), server_default=EMPTY_LIST, nullable=False)


def upgrade() -> None:
    op.create_table(
        "portfolios",
        sa.Column("profile_id", sa.UUID(), nullable=False),
        sa.Column("slug", sa.String(length=60), nullable=False),
        sa.Column("headline", sa.String(length=255), nullable=True),
        sa.Column("bio", sa.Text(), nullable=True),
        sa.Column("is_published", sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["profile_id"], ["individual_profiles.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("profile_id", name="uq_portfolios_profile_id"),
        sa.UniqueConstraint("slug", name="uq_portfolios_slug"),
    )
    op.add_column("portfolio_projects", sa.Column("content", sa.Text(), nullable=True))
    op.add_column("portfolio_projects", sa.Column("outcomes", sa.Text(), nullable=True))
    op.add_column("portfolio_projects", sa.Column("category", sa.String(length=100), nullable=True))
    op.add_column("portfolio_projects", sa.Column("role", sa.String(length=150), nullable=True))
    op.add_column("portfolio_projects", sa.Column("date_label", sa.String(length=100), nullable=True))
    op.add_column("portfolio_projects", _json_list("skills"))
    op.add_column("portfolio_projects", _json_list("image_urls"))
    op.add_column("portfolio_projects", _json_list("extra_sections"))
    op.add_column(
        "portfolio_projects",
        sa.Column("is_public", sa.Boolean(), server_default=sa.false(), nullable=False),
    )


def downgrade() -> None:
    for name in (
        "is_public",
        "extra_sections",
        "image_urls",
        "skills",
        "date_label",
        "role",
        "category",
        "outcomes",
        "content",
    ):
        op.drop_column("portfolio_projects", name)
    op.drop_table("portfolios")
