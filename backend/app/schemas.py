from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field


# --- Auth & Members ---

class RegisterRequest(BaseModel):
    email: EmailStr
    username: str = Field(min_length=2, max_length=100)
    full_name: str = Field(min_length=1, max_length=200)
    password: str = Field(min_length=6, max_length=128)


class LoginRequest(BaseModel):
    identifier: str = Field(description="Email or username")
    password: str


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=6, max_length=128)


class MemberCreate(BaseModel):
    email: EmailStr
    username: str = Field(min_length=2, max_length=100)
    full_name: str = Field(min_length=1, max_length=200)
    password: str = Field(min_length=6, max_length=128)
    role: Literal["admin", "librarian", "member"] = "member"
    is_active: bool = True
    plan_slug: str | None = None


class MemberUpdate(BaseModel):
    email: EmailStr | None = None
    username: str | None = Field(default=None, min_length=2, max_length=100)
    full_name: str | None = Field(default=None, min_length=1, max_length=200)
    password: str | None = Field(default=None, min_length=6, max_length=128)
    role: Literal["admin", "librarian", "member"] | None = None
    is_active: bool | None = None
    avatar_url: str | None = None


class MembershipBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    plan_id: str
    plan_slug: str | None = None
    plan_name: str | None = None
    status: str
    started_at: datetime
    expires_at: datetime | None
    auto_renew: bool


class MemberOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: str
    username: str
    full_name: str
    role: str
    is_active: bool
    avatar_url: str | None = None
    created_at: datetime
    last_login_at: datetime | None = None
    active_membership: MembershipBrief | None = None
    books_started: int = 0
    books_completed: int = 0
    average_progress_percentage: float = 0.0


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    member: MemberOut


# --- Membership Plans & Memberships ---

class MembershipPlanCreate(BaseModel):
    slug: str = Field(min_length=2, max_length=64)
    name: str = Field(min_length=1, max_length=120)
    description: str = ""
    max_books: int = Field(default=25, ge=1)
    ai_credits_per_month: int = Field(default=10, ge=0)
    duration_days: int = Field(default=30, ge=1)
    price_cents: int = Field(default=0, ge=0)
    features: list[str] = Field(default_factory=list)
    is_active: bool = True


class MembershipPlanUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    max_books: int | None = Field(default=None, ge=1)
    ai_credits_per_month: int | None = Field(default=None, ge=0)
    duration_days: int | None = Field(default=None, ge=1)
    price_cents: int | None = Field(default=None, ge=0)
    features: list[str] | None = None
    is_active: bool | None = None


class MembershipPlanOut(BaseModel):
    id: str
    slug: str
    name: str
    description: str
    max_books: int
    ai_credits_per_month: int
    duration_days: int
    price_cents: int
    features: list[str]
    is_active: bool
    created_at: datetime


class MembershipAssignRequest(BaseModel):
    member_id: str
    plan_id: str | None = None
    plan_slug: str | None = None
    auto_renew: bool = False
    duration_days_override: int | None = Field(default=None, ge=1)
    notes: str = ""


class MembershipUpdateRequest(BaseModel):
    plan_id: str | None = None
    status: Literal["active", "paused", "expired", "canceled"] | None = None
    auto_renew: bool | None = None
    extend_days: int | None = Field(default=None, ge=1)
    notes: str | None = None


class MembershipOut(BaseModel):
    id: str
    member_id: str
    member_name: str | None = None
    member_email: str | None = None
    plan_id: str
    plan_slug: str | None = None
    plan_name: str | None = None
    status: str
    started_at: datetime
    expires_at: datetime | None
    auto_renew: bool
    notes: str
    created_at: datetime


# --- Books & Progress ---

class BookCreate(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    author: str = "Unknown Author"
    isbn: str | None = None
    description: str = ""
    total_pages: int = Field(default=1, ge=1)
    source_type: Literal["upload", "scan"] = "upload"


class BookUpdate(BaseModel):
    title: str | None = None
    author: str | None = None
    isbn: str | None = None
    description: str | None = None
    total_pages: int | None = Field(default=None, ge=1)


class BookOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    author: str
    isbn: str | None = None
    description: str
    total_pages: int
    file_path: str | None = None
    cover_path: str | None = None
    file_url: str | None = None
    cover_url: str | None = None
    source_type: str
    created_by: str | None = None
    created_at: datetime


class ProgressUpdateRequest(BaseModel):
    current_page: int = Field(ge=0)
    total_pages: int | None = Field(default=None, ge=1)
    reading_seconds_delta: int = Field(default=0, ge=0)
    visited_pages: list[int] | None = None
    calculation_mode: Literal["highest_page", "unique_pages"] | None = None


class ReadingProgressOut(BaseModel):
    id: str
    member_id: str
    book_id: str
    book_title: str | None = None
    book_author: str | None = None
    current_page: int
    highest_page: int
    total_pages: int
    visited_pages_count: int
    percentage: float
    status: str
    total_reading_seconds: int
    last_read_at: datetime | None = None
    calculation_mode: str = "highest_page"


class ReadingSessionCreate(BaseModel):
    book_id: str
    start_page: int = Field(ge=0)
    end_page: int = Field(ge=0)
    duration_seconds: int = Field(ge=0)


class AnnotationCreate(BaseModel):
    book_id: str
    page_number: int = Field(ge=1)
    quote: str = ""
    note: str = ""
    color: str = "amber"


class AnnotationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    member_id: str
    book_id: str
    page_number: int
    quote: str
    note: str
    color: str
    created_at: datetime


class LibraryStatsOut(BaseModel):
    total_members: int
    active_memberships: int
    total_books: int
    scanned_books: int
    completed_books_count: int
    average_completion_percentage: float
    total_reading_seconds: int


# --- Scanner & AI ---

class ScanSessionCreate(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    author: str = "Unknown Author"
    isbn: str | None = None
    description: str = ""


class ScanReorderRequest(BaseModel):
    page_ids: list[str]


class ScanEnhanceRequest(BaseModel):
    page_ids: list[str] | None = None
    provider: Literal["openai", "gemini", "replicate", "local"] | None = None
    lift_shadows: bool = True
    sharpen_print: bool = True
    grayscale: bool = False


class GenerateCoverRequest(BaseModel):
    prompt: str | None = None
    style: str | None = None
    provider: Literal["openai", "gemini", "replicate", "local"] | None = None


class ForgePdfRequest(BaseModel):
    title: str | None = None
    author: str | None = None
    use_enhanced: bool = True
    dpi: int | None = Field(default=None, ge=72, le=600)


class ScanPageOut(BaseModel):
    id: str
    session_id: str
    page_order: int
    original_url: str
    enhanced_url: str | None = None
    status: str
    enhancement_provider: str | None = None
    enhancement_notes: str
    width: int | None = None
    height: int | None = None
    created_at: datetime


class ScanSessionOut(BaseModel):
    id: str
    member_id: str
    title: str
    author: str
    isbn: str | None = None
    description: str
    status: str
    cover_url: str | None = None
    cover_prompt: str | None = None
    cover_provider: str | None = None
    output_book_id: str | None = None
    pages: list[ScanPageOut] = Field(default_factory=list)
    created_at: datetime


# --- App Settings ---

class AppSettingsOut(BaseModel):
    library_name: str
    default_membership_plan: str
    auto_expire_memberships: bool
    progress_calculation_mode: str
    scanner_default_dpi: int
    scanner_auto_enhance: bool
    scanner_output_format: str
    ai_provider: str
    ai_enhance_model: str
    ai_cover_model: str
    ai_cover_style: str
    openai_api_key_masked: str
    gemini_api_key_masked: str
    replicate_api_key_masked: str
    has_openai_key: bool
    has_gemini_key: bool
    has_replicate_key: bool
    storage_dir: str
    auto_lock_minutes: int
    default_theme: str
    updated_at: datetime


class AppSettingsUpdate(BaseModel):
    library_name: str | None = None
    default_membership_plan: str | None = None
    auto_expire_memberships: bool | None = None
    progress_calculation_mode: Literal["highest_page", "unique_pages"] | None = None
    scanner_default_dpi: int | None = Field(default=None, ge=72, le=600)
    scanner_auto_enhance: bool | None = None
    scanner_output_format: Literal["pdf", "pdfa"] | None = None
    ai_provider: Literal["openai", "gemini", "replicate"] | None = None
    ai_enhance_model: str | None = None
    ai_cover_model: str | None = None
    ai_cover_style: str | None = None
    openai_api_key: str | None = None
    gemini_api_key: str | None = None
    replicate_api_key: str | None = None
    storage_dir: str | None = None
    auto_lock_minutes: int | None = Field(default=None, ge=1, le=240)
    default_theme: Literal["night-sea", "parchment"] | None = None
