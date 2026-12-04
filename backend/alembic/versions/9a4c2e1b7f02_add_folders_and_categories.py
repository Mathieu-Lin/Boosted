"""add_folders_and_categories

Revision ID: 9a4c2e1b7f02
Revises: 3fdeaf529301
Create Date: 2026-12-04 00:15:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
import sqlmodel

revision: str = "9a4c2e1b7f02"
down_revision: Union[str, None] = "3fdeaf529301"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "folders",
        sa.Column("name", sqlmodel.sql.sqltypes.AutoString(), nullable=False),
        sa.Column("description", sqlmodel.sql.sqltypes.AutoString(), nullable=True),
        sa.Column("color", sqlmodel.sql.sqltypes.AutoString(), nullable=False, server_default="indigo"),
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_folders_name"), "folders", ["name"], unique=False)

    op.add_column("decks", sa.Column("category", sqlmodel.sql.sqltypes.AutoString(), nullable=True))
    op.add_column("decks", sa.Column("folder_id", sa.Integer(), nullable=True))
    op.create_index(op.f("ix_decks_category"), "decks", ["category"], unique=False)
    op.create_index(op.f("ix_decks_folder_id"), "decks", ["folder_id"], unique=False)
    op.create_foreign_key(
        "fk_decks_folder_id_folders",
        "decks",
        "folders",
        ["folder_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    op.drop_constraint("fk_decks_folder_id_folders", "decks", type_="foreignkey")
    op.drop_index(op.f("ix_decks_folder_id"), table_name="decks")
    op.drop_index(op.f("ix_decks_category"), table_name="decks")
    op.drop_column("decks", "folder_id")
    op.drop_column("decks", "category")
    op.drop_index(op.f("ix_folders_name"), table_name="folders")
    op.drop_table("folders")
