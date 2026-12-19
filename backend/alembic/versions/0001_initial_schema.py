"""Initial ReadingLife schema

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-19 00:00:00
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "members",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("email", sa.String(255), nullable=False, unique=True),
        sa.Column("username", sa.String(100), nullable=False, unique=True),
        sa.Column("full_name", sa.String(200), nullable=False),
        sa.Column("password_hash", sa.String(512), nullable=False),
        sa.Column("role", sa.String(32), nullable=False, server_default="member"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("avatar_url", sa.String(500), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_login_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_members_email", "members", ["email"])
    op.create_index("ix_members_username", "members", ["username"])

    op.create_table(
        "membership_plans",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("slug", sa.String(64), nullable=False, unique=True),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("description", sa.Text(), nullable=False, server_default=""),
        sa.Column("max_books", sa.Integer(), nullable=False, server_default="25"),
        sa.Column("ai_credits_per_month", sa.Integer(), nullable=False, server_default="10"),
        sa.Column("duration_days", sa.Integer(), nullable=False, server_default="30"),
        sa.Column("price_cents", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("features_json", sa.Text(), nullable=False, server_default="[]"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_membership_plans_slug", "membership_plans", ["slug"])

    op.create_table(
        "memberships",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("member_id", sa.String(36), sa.ForeignKey("members.id", ondelete="CASCADE"), nullable=False),
        sa.Column("plan_id", sa.String(36), sa.ForeignKey("membership_plans.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("status", sa.String(32), nullable=False, server_default="active"),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("auto_renew", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("notes", sa.Text(), nullable=False, server_default=""),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_memberships_member_id", "memberships", ["member_id"])
    op.create_index("ix_memberships_plan_id", "memberships", ["plan_id"])

    op.create_table(
        "books",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("title", sa.String(300), nullable=False),
        sa.Column("author", sa.String(200), nullable=False, server_default="Unknown Author"),
        sa.Column("isbn", sa.String(64), nullable=True),
        sa.Column("description", sa.Text(), nullable=False, server_default=""),
        sa.Column("total_pages", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("file_path", sa.String(500), nullable=True),
        sa.Column("cover_path", sa.String(500), nullable=True),
        sa.Column("source_type", sa.String(32), nullable=False, server_default="upload"),
        sa.Column("created_by", sa.String(36), sa.ForeignKey("members.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_books_title", "books", ["title"])

    op.create_table(
        "reading_progress",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("member_id", sa.String(36), sa.ForeignKey("members.id", ondelete="CASCADE"), nullable=False),
        sa.Column("book_id", sa.String(36), sa.ForeignKey("books.id", ondelete="CASCADE"), nullable=False),
        sa.Column("current_page", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("highest_page", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("total_pages", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("visited_pages_json", sa.Text(), nullable=False, server_default="[]"),
        sa.Column("percentage", sa.Float(), nullable=False, server_default="0"),
        sa.Column("status", sa.String(32), nullable=False, server_default="not_started"),
        sa.Column("total_reading_seconds", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("last_read_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("member_id", "book_id", name="uq_member_book_progress"),
    )
    op.create_index("ix_reading_progress_member_id", "reading_progress", ["member_id"])
    op.create_index("ix_reading_progress_book_id", "reading_progress", ["book_id"])

    op.create_table(
        "reading_sessions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("member_id", sa.String(36), sa.ForeignKey("members.id", ondelete="CASCADE"), nullable=False),
        sa.Column("book_id", sa.String(36), sa.ForeignKey("books.id", ondelete="CASCADE"), nullable=False),
        sa.Column("start_page", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("end_page", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("duration_seconds", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "annotations",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("member_id", sa.String(36), sa.ForeignKey("members.id", ondelete="CASCADE"), nullable=False),
        sa.Column("book_id", sa.String(36), sa.ForeignKey("books.id", ondelete="CASCADE"), nullable=False),
        sa.Column("page_number", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("quote", sa.Text(), nullable=False, server_default=""),
        sa.Column("note", sa.Text(), nullable=False, server_default=""),
        sa.Column("color", sa.String(32), nullable=False, server_default="amber"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "scan_sessions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("member_id", sa.String(36), sa.ForeignKey("members.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(300), nullable=False),
        sa.Column("author", sa.String(200), nullable=False, server_default="Unknown Author"),
        sa.Column("isbn", sa.String(64), nullable=True),
        sa.Column("description", sa.Text(), nullable=False, server_default=""),
        sa.Column("status", sa.String(32), nullable=False, server_default="draft"),
        sa.Column("cover_path", sa.String(500), nullable=True),
        sa.Column("cover_prompt", sa.Text(), nullable=True),
        sa.Column("cover_provider", sa.String(64), nullable=True),
        sa.Column("output_book_id", sa.String(36), sa.ForeignKey("books.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "scan_pages",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("session_id", sa.String(36), sa.ForeignKey("scan_sessions.id", ondelete="CASCADE"), nullable=False),
        sa.Column("page_order", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("original_path", sa.String(500), nullable=False),
        sa.Column("enhanced_path", sa.String(500), nullable=True),
        sa.Column("status", sa.String(32), nullable=False, server_default="raw"),
        sa.Column("enhancement_provider", sa.String(64), nullable=True),
        sa.Column("enhancement_notes", sa.Text(), nullable=False, server_default=""),
        sa.Column("width", sa.Integer(), nullable=True),
        sa.Column("height", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "app_settings",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("library_name", sa.String(200), nullable=False, server_default="ReadingLife Study"),
        sa.Column("default_membership_plan", sa.String(64), nullable=False, server_default="free"),
        sa.Column("auto_expire_memberships", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("progress_calculation_mode", sa.String(32), nullable=False, server_default="highest_page"),
        sa.Column("scanner_default_dpi", sa.Integer(), nullable=False, server_default="300"),
        sa.Column("scanner_auto_enhance", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("scanner_output_format", sa.String(16), nullable=False, server_default="pdf"),
        sa.Column("ai_provider", sa.String(32), nullable=False, server_default="openai"),
        sa.Column("ai_enhance_model", sa.String(120), nullable=False, server_default="gpt-image-1"),
        sa.Column("ai_cover_model", sa.String(120), nullable=False, server_default="gpt-image-1"),
        sa.Column("ai_cover_style", sa.String(120), nullable=False, server_default="classic clothbound literary edition with gold foil"),
        sa.Column("openai_api_key", sa.String(500), nullable=False, server_default=""),
        sa.Column("gemini_api_key", sa.String(500), nullable=False, server_default=""),
        sa.Column("replicate_api_key", sa.String(500), nullable=False, server_default=""),
        sa.Column("storage_dir", sa.String(500), nullable=False, server_default="./storage"),
        sa.Column("auto_lock_minutes", sa.Integer(), nullable=False, server_default="15"),
        sa.Column("default_theme", sa.String(32), nullable=False, server_default="night-sea"),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("app_settings")
    op.drop_table("scan_pages")
    op.drop_table("scan_sessions")
    op.drop_table("annotations")
    op.drop_table("reading_sessions")
    op.drop_table("reading_progress")
    op.drop_table("books")
    op.drop_table("memberships")
    op.drop_table("membership_plans")
    op.drop_table("members")
