"""v101 baseline schema placeholder

Revision ID: v101baseline
Revises:
Create Date: 2026-03-22

This migration file is intentionally lightweight.
Use it as a stable starting point for future autogenerate revisions.
"""

from alembic import op
import sqlalchemy as sa

revision = "v101baseline"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    # Baseline placeholder. Existing deployments may already have tables created.
    # Future versions should add proper incremental revisions from this point.
    pass


def downgrade():
    pass
