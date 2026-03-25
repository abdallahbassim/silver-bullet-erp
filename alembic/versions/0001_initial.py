"""initial

Revision ID: 0001_initial
Revises: None
Create Date: 2026-03-19

"""
from alembic import op
import sqlalchemy as sa

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Baseline migration placeholder.
    # For a fresh DB, this version keeps the project simple:
    # the app can still use Base.metadata.create_all during transition.
    # Future revisions should move fully to Alembic-managed schema.
    pass


def downgrade() -> None:
    pass
