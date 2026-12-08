"""Hapus master data letak (sudah tidak dipakai).

Revision ID: 0053_drop_letak
Revises: 0052_pejabat_m2m
Create Date: 2026-12-08
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect

revision = "0053_drop_letak"
down_revision = "0052_pejabat_m2m"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    if "letak" in inspect(bind).get_table_names():
        op.drop_table("letak")


def downgrade() -> None:
    bind = op.get_bind()
    if "letak" not in inspect(bind).get_table_names():
        op.create_table(
            "letak",
            sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("nama_desa", sa.String(length=150), nullable=False),
            sa.Column("kecamatan_id", sa.Integer(), nullable=True),
        )
