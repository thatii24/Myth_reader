from datetime import datetime, timedelta, timezone
import json
import logging
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..models import AppSettings, Member, Membership, MembershipPlan, ReadingProgress
from ..security import hash_password

logger = logging.getLogger(__name__)


DEFAULT_PLANS = [
    {
        "slug": "free",
        "name": "Free Reader",
        "description": "Personal starter shelf with basic scanning and reading progress tracking.",
        "max_books": 15,
        "ai_credits_per_month": 5,
        "duration_days": 3650,
        "price_cents": 0,
        "features": ["Up to 15 books", "5 AI scan credits / month", "Accurate reading progress"],
    },
    {
        "slug": "standard",
        "name": "Standard Member",
        "description": "Everyday reading library with expanded shelf capacity and monthly AI scans.",
        "max_books": 100,
        "ai_credits_per_month": 40,
        "duration_days": 30,
        "price_cents": 499,
        "features": ["Up to 100 books", "40 AI scan & cover credits / month", "Multi-device sync"],
    },
    {
        "slug": "scholar",
        "name": "Scholar Study",
        "description": "Built for avid researchers scanning physical editions and keeping deep annotations.",
        "max_books": 500,
        "ai_credits_per_month": 150,
        "duration_days": 30,
        "price_cents": 999,
        "features": ["Up to 500 books", "150 AI scan & cover credits / month", "Priority HD PDF forging"],
    },
    {
        "slug": "premium",
        "name": "Archivist Premium",
        "description": "Unlimited personal archive with maximum AI enhancement and cover studio credits.",
        "max_books": 10000,
        "ai_credits_per_month": 1000,
        "duration_days": 365,
        "price_cents": 7900,
        "features": ["10,000 books archive", "1,000 AI credits / month", "Full studio & librarian tools"],
    },
]


def ensure_app_settings(db: Session) -> AppSettings:
    row = db.get(AppSettings, 1)
    if row is None:
        row = AppSettings(
            id=1,
            ai_provider=settings.ai_provider or "openai",
            openai_api_key=settings.openai_api_key or "",
            gemini_api_key=settings.gemini_api_key or "",
            replicate_api_key=settings.replicate_api_key or "",
            storage_dir=settings.storage_dir,
        )
        db.add(row)
        db.commit()
        db.refresh(row)
    return row


def seed_defaults(db: Session) -> None:
    """Seed default membership plans, singleton app settings, and initial admin account."""
    ensure_app_settings(db)

    # Seed membership plans
    for plan_data in DEFAULT_PLANS:
        existing = db.scalar(select(MembershipPlan).where(MembershipPlan.slug == plan_data["slug"]))
        if existing is None:
            plan = MembershipPlan(
                slug=plan_data["slug"],
                name=plan_data["name"],
                description=plan_data["description"],
                max_books=plan_data["max_books"],
                ai_credits_per_month=plan_data["ai_credits_per_month"],
                duration_days=plan_data["duration_days"],
                price_cents=plan_data["price_cents"],
                features_json=json.dumps(plan_data["features"]),
                is_active=True,
            )
            db.add(plan)
    db.commit()

    # Seed initial admin if no admin exists
    existing_admin = db.scalar(select(Member).where(Member.role == "admin"))
    admin_password = (settings.default_admin_password or "").strip()
    if existing_admin is None and not admin_password:
        logger.warning(
            "No admin account exists and DEFAULT_ADMIN_PASSWORD is not set in backend/.env; "
            "skipping admin creation. Set DEFAULT_ADMIN_PASSWORD and restart the server."
        )
    elif existing_admin is None:
        admin = Member(
            email=settings.default_admin_email.lower(),
            username=settings.default_admin_username.lower(),
            full_name=settings.default_admin_name,
            password_hash=hash_password(admin_password),
            role="admin",
            is_active=True,
        )
        db.add(admin)
        db.flush()

        premium = db.scalar(select(MembershipPlan).where(MembershipPlan.slug == "premium"))
        if premium is not None:
            now = datetime.now(timezone.utc)
            db.add(
                Membership(
                    member_id=admin.id,
                    plan_id=premium.id,
                    status="active",
                    started_at=now,
                    expires_at=now + timedelta(days=premium.duration_days),
                    auto_renew=True,
                    notes="Initial administrator membership",
                )
            )
        db.commit()


def expire_overdue_memberships(db: Session) -> int:
    """Mark active memberships past expires_at as expired when auto_expire_memberships is enabled."""
    app_cfg = ensure_app_settings(db)
    if not app_cfg.auto_expire_memberships:
        return 0
    now = datetime.now(timezone.utc)
    active_rows = db.scalars(
        select(Membership).where(Membership.status == "active", Membership.expires_at.is_not(None))
    ).all()
    count = 0
    for m in active_rows:
        exp = m.expires_at
        if exp is not None:
            if exp.tzinfo is None:
                exp = exp.replace(tzinfo=timezone.utc)
            if exp < now:
                m.status = "expired"
                count += 1
    if count:
        db.commit()
    return count


def calculate_accurate_percentage(
    *,
    highest_page: int,
    visited_pages: set[int],
    total_pages: int,
    mode: str = "highest_page",
) -> tuple[float, str]:
    """
    Calculate accurate reading completion percentage (0.00 to 100.00, 2 decimal places)
    and reading status ('not_started' | 'reading' | 'completed').
    """
    safe_total = max(int(total_pages), 1)
    if mode == "unique_pages":
        valid_pages = {p for p in visited_pages if 1 <= p <= safe_total}
        numerator = min(len(valid_pages), safe_total)
    else:
        numerator = min(max(int(highest_page), 0), safe_total)

    pct = round((numerator / safe_total) * 100.0, 2)
    pct = max(0.0, min(100.0, pct))

    if pct >= 100.0:
        status = "completed"
    elif pct > 0.0:
        status = "reading"
    else:
        status = "not_started"
    return pct, status


def build_member_out_dict(db: Session, member: Member) -> dict:
    """Assemble MemberOut dictionary including active membership and reading progress stats."""
    active_m = db.scalar(
        select(Membership)
        .where(Membership.member_id == member.id)
        .order_by(Membership.created_at.desc())
    )
    active_brief = None
    if active_m is not None:
        plan = db.get(MembershipPlan, active_m.plan_id)
        active_brief = {
            "id": active_m.id,
            "plan_id": active_m.plan_id,
            "plan_slug": plan.slug if plan else None,
            "plan_name": plan.name if plan else None,
            "status": active_m.status,
            "started_at": active_m.started_at,
            "expires_at": active_m.expires_at,
            "auto_renew": active_m.auto_renew,
        }

    progress_rows = db.scalars(
        select(ReadingProgress).where(ReadingProgress.member_id == member.id)
    ).all()
    started = sum(1 for p in progress_rows if p.percentage > 0)
    completed = sum(1 for p in progress_rows if p.status == "completed")
    avg_pct = (
        round(sum(p.percentage for p in progress_rows) / len(progress_rows), 2)
        if progress_rows
        else 0.0
    )

    return {
        "id": member.id,
        "email": member.email,
        "username": member.username,
        "full_name": member.full_name,
        "role": member.role,
        "is_active": member.is_active,
        "avatar_url": member.avatar_url,
        "created_at": member.created_at,
        "last_login_at": member.last_login_at,
        "active_membership": active_brief,
        "books_started": started,
        "books_completed": completed,
        "average_progress_percentage": avg_pct,
    }
