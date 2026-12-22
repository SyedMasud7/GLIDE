"""allow programmes of one to five years

Existing programmes keep four years.

Revision ID: c9e6a1f47b80
Revises: b8d5f0e36a79
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c9e6a1f47b80"
down_revision: Union[str, None] = "b8d5f0e36a79"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "institution_programmes",
        sa.Column("duration_years", sa.Integer(), server_default="4", nullable=False),
    )
    op.create_check_constraint(
        "ck_institution_programmes_duration", "institution_programmes", "duration_years BETWEEN 1 AND 5"
    )
    op.drop_constraint("ck_institution_cohorts_year", "institution_cohorts", type_="check")
    op.create_check_constraint("ck_institution_cohorts_year", "institution_cohorts", "year BETWEEN 1 AND 5")


def downgrade() -> None:
    # Fails on purpose, without changing anything, while a fifth year is stored.
    op.drop_constraint("ck_institution_cohorts_year", "institution_cohorts", type_="check")
    op.create_check_constraint("ck_institution_cohorts_year", "institution_cohorts", "year BETWEEN 1 AND 4")
    op.drop_constraint("ck_institution_programmes_duration", "institution_programmes", type_="check")
    op.drop_column("institution_programmes", "duration_years")
