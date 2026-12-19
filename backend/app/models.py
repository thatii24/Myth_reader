from datetime import datetime, timezone
import uuid
from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_uuid() -> str:
    return str(uuid.uuid4())


class Member(Base):
    __tablename__ = "members"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    username: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(512), nullable=False)
    role: Mapped[str] = mapped_column(String(32), default="member", nullable=False)  # admin | librarian | member
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    memberships: Mapped[list["Membership"]] = relationship(
        "Membership", back_populates="member", cascade="all, delete-orphan"
    )
    progress_records: Mapped[list["ReadingProgress"]] = relationship(
        "ReadingProgress", back_populates="member", cascade="all, delete-orphan"
    )
    reading_sessions: Mapped[list["ReadingSession"]] = relationship(
        "ReadingSession", back_populates="member", cascade="all, delete-orphan"
    )
    annotations: Mapped[list["Annotation"]] = relationship(
        "Annotation", back_populates="member", cascade="all, delete-orphan"
    )
    scan_sessions: Mapped[list["ScanSession"]] = relationship(
        "ScanSession", back_populates="member", cascade="all, delete-orphan"
    )


class MembershipPlan(Base):
    __tablename__ = "membership_plans"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    slug: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    max_books: Mapped[int] = mapped_column(Integer, default=25, nullable=False)
    ai_credits_per_month: Mapped[int] = mapped_column(Integer, default=10, nullable=False)
    duration_days: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    price_cents: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    features_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    memberships: Mapped[list["Membership"]] = relationship("Membership", back_populates="plan")


class Membership(Base):
    __tablename__ = "memberships"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    member_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("members.id", ondelete="CASCADE"), index=True, nullable=False
    )
    plan_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("membership_plans.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(32), default="active", nullable=False
    )  # active | paused | expired | canceled
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    auto_renew: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    member: Mapped["Member"] = relationship("Member", back_populates="memberships")
    plan: Mapped["MembershipPlan"] = relationship("MembershipPlan", back_populates="memberships")


class Book(Base):
    __tablename__ = "books"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    title: Mapped[str] = mapped_column(String(300), index=True, nullable=False)
    author: Mapped[str] = mapped_column(String(200), default="Unknown Author", nullable=False)
    isbn: Mapped[str | None] = mapped_column(String(64), nullable=True)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    total_pages: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    file_path: Mapped[str | None] = mapped_column(String(500), nullable=True)
    cover_path: Mapped[str | None] = mapped_column(String(500), nullable=True)
    source_type: Mapped[str] = mapped_column(String(32), default="upload", nullable=False)  # upload | scan
    created_by: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("members.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    progress_records: Mapped[list["ReadingProgress"]] = relationship(
        "ReadingProgress", back_populates="book", cascade="all, delete-orphan"
    )
    annotations: Mapped[list["Annotation"]] = relationship(
        "Annotation", back_populates="book", cascade="all, delete-orphan"
    )


class ReadingProgress(Base):
    __tablename__ = "reading_progress"
    __table_args__ = (UniqueConstraint("member_id", "book_id", name="uq_member_book_progress"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    member_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("members.id", ondelete="CASCADE"), index=True, nullable=False
    )
    book_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("books.id", ondelete="CASCADE"), index=True, nullable=False
    )
    current_page: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    highest_page: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_pages: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    visited_pages_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    percentage: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    status: Mapped[str] = mapped_column(
        String(32), default="not_started", nullable=False
    )  # not_started | reading | completed
    total_reading_seconds: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    member: Mapped["Member"] = relationship("Member", back_populates="progress_records")
    book: Mapped["Book"] = relationship("Book", back_populates="progress_records")


class ReadingSession(Base):
    __tablename__ = "reading_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    member_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("members.id", ondelete="CASCADE"), index=True, nullable=False
    )
    book_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("books.id", ondelete="CASCADE"), index=True, nullable=False
    )
    start_page: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    end_page: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    duration_seconds: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    ended_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    member: Mapped["Member"] = relationship("Member", back_populates="reading_sessions")


class Annotation(Base):
    __tablename__ = "annotations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    member_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("members.id", ondelete="CASCADE"), index=True, nullable=False
    )
    book_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("books.id", ondelete="CASCADE"), index=True, nullable=False
    )
    page_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    quote: Mapped[str] = mapped_column(Text, default="", nullable=False)
    note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    color: Mapped[str] = mapped_column(String(32), default="amber", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    member: Mapped["Member"] = relationship("Member", back_populates="annotations")
    book: Mapped["Book"] = relationship("Book", back_populates="annotations")


class ScanSession(Base):
    __tablename__ = "scan_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    member_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("members.id", ondelete="CASCADE"), index=True, nullable=False
    )
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    author: Mapped[str] = mapped_column(String(200), default="Unknown Author", nullable=False)
    isbn: Mapped[str | None] = mapped_column(String(64), nullable=True)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="draft", nullable=False)  # draft | enhanced | forged
    cover_path: Mapped[str | None] = mapped_column(String(500), nullable=True)
    cover_prompt: Mapped[str | None] = mapped_column(Text, nullable=True)
    cover_provider: Mapped[str | None] = mapped_column(String(64), nullable=True)
    output_book_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("books.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    member: Mapped["Member"] = relationship("Member", back_populates="scan_sessions")
    pages: Mapped[list["ScanPage"]] = relationship(
        "ScanPage",
        back_populates="session",
        cascade="all, delete-orphan",
        order_by="ScanPage.page_order",
    )


class ScanPage(Base):
    __tablename__ = "scan_pages"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    session_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("scan_sessions.id", ondelete="CASCADE"), index=True, nullable=False
    )
    page_order: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    original_path: Mapped[str] = mapped_column(String(500), nullable=False)
    enhanced_path: Mapped[str | None] = mapped_column(String(500), nullable=True)
    status: Mapped[str] = mapped_column(String(32), default="raw", nullable=False)  # raw | enhanced | failed
    enhancement_provider: Mapped[str | None] = mapped_column(String(64), nullable=True)
    enhancement_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    width: Mapped[int | None] = mapped_column(Integer, nullable=True)
    height: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    session: Mapped["ScanSession"] = relationship("ScanSession", back_populates="pages")


class AppSettings(Base):
    __tablename__ = "app_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    library_name: Mapped[str] = mapped_column(String(200), default="ReadingLife Study", nullable=False)
    default_membership_plan: Mapped[str] = mapped_column(String(64), default="free", nullable=False)
    auto_expire_memberships: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    progress_calculation_mode: Mapped[str] = mapped_column(
        String(32), default="highest_page", nullable=False
    )  # highest_page | unique_pages
    scanner_default_dpi: Mapped[int] = mapped_column(Integer, default=300, nullable=False)
    scanner_auto_enhance: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    scanner_output_format: Mapped[str] = mapped_column(String(16), default="pdf", nullable=False)
    ai_provider: Mapped[str] = mapped_column(String(32), default="openai", nullable=False)  # openai | gemini | replicate
    ai_enhance_model: Mapped[str] = mapped_column(String(120), default="gpt-image-1", nullable=False)
    ai_cover_model: Mapped[str] = mapped_column(String(120), default="gpt-image-1", nullable=False)
    ai_cover_style: Mapped[str] = mapped_column(
        String(120), default="classic clothbound literary edition with gold foil", nullable=False
    )
    openai_api_key: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    gemini_api_key: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    replicate_api_key: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    storage_dir: Mapped[str] = mapped_column(String(500), default="./storage", nullable=False)
    auto_lock_minutes: Mapped[int] = mapped_column(Integer, default=15, nullable=False)
    default_theme: Mapped[str] = mapped_column(String(32), default="night-sea", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
