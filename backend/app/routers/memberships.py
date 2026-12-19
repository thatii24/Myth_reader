from datetime import datetime, timedelta, timezone
import json
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Member, Membership, MembershipPlan
from ..schemas import (
    MembershipAssignRequest,
    MembershipOut,
    MembershipPlanCreate,
    MembershipPlanOut,
    MembershipPlanUpdate,
    MembershipUpdateRequest,
)
from ..security import get_current_member, require_staff
from ..services.bootstrap import expire_overdue_memberships

router = APIRouter(prefix="/api/memberships", tags=["memberships"])


def _plan_to_out(plan: MembershipPlan) -> MembershipPlanOut:
    try:
        features = json.loads(plan.features_json) if plan.features_json else []
    except json.JSONDecodeError:
        features = []
    return MembershipPlanOut(
        id=plan.id,
        slug=plan.slug,
        name=plan.name,
        description=plan.description,
        max_books=plan.max_books,
        ai_credits_per_month=plan.ai_credits_per_month,
        duration_days=plan.duration_days,
        price_cents=plan.price_cents,
        features=features,
        is_active=plan.is_active,
        created_at=plan.created_at,
    )


def _membership_to_out(db: Session, m: Membership) -> MembershipOut:
    member = db.get(Member, m.member_id)
    plan = db.get(MembershipPlan, m.plan_id)
    return MembershipOut(
        id=m.id,
        member_id=m.member_id,
        member_name=member.full_name if member else None,
        member_email=member.email if member else None,
        plan_id=m.plan_id,
        plan_slug=plan.slug if plan else None,
        plan_name=plan.name if plan else None,
        status=m.status,
        started_at=m.started_at,
        expires_at=m.expires_at,
        auto_renew=m.auto_renew,
        notes=m.notes,
        created_at=m.created_at,
    )


# --- Plans ---

@router.get("/plans", response_model=list[MembershipPlanOut])
def list_plans(
    include_inactive: bool = False,
    db: Session = Depends(get_db),
):
    stmt = select(MembershipPlan).order_by(MembershipPlan.price_cents.asc())
    if not include_inactive:
        stmt = stmt.where(MembershipPlan.is_active.is_(True))
    return [_plan_to_out(p) for p in db.scalars(stmt).all()]


@router.post("/plans", response_model=MembershipPlanOut, status_code=status.HTTP_201_CREATED)
def create_plan(
    payload: MembershipPlanCreate,
    _: Member = Depends(require_staff),
    db: Session = Depends(get_db),
):
    slug = payload.slug.lower().strip()
    if db.scalar(select(MembershipPlan).where(MembershipPlan.slug == slug)):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Plan slug already exists")
    plan = MembershipPlan(
        slug=slug,
        name=payload.name.strip(),
        description=payload.description,
        max_books=payload.max_books,
        ai_credits_per_month=payload.ai_credits_per_month,
        duration_days=payload.duration_days,
        price_cents=payload.price_cents,
        features_json=json.dumps(payload.features),
        is_active=payload.is_active,
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return _plan_to_out(plan)


@router.patch("/plans/{plan_id}", response_model=MembershipPlanOut)
def update_plan(
    plan_id: str,
    payload: MembershipPlanUpdate,
    _: Member = Depends(require_staff),
    db: Session = Depends(get_db),
):
    plan = db.get(MembershipPlan, plan_id)
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")
    if payload.name is not None:
        plan.name = payload.name.strip()
    if payload.description is not None:
        plan.description = payload.description
    if payload.max_books is not None:
        plan.max_books = payload.max_books
    if payload.ai_credits_per_month is not None:
        plan.ai_credits_per_month = payload.ai_credits_per_month
    if payload.duration_days is not None:
        plan.duration_days = payload.duration_days
    if payload.price_cents is not None:
        plan.price_cents = payload.price_cents
    if payload.features is not None:
        plan.features_json = json.dumps(payload.features)
    if payload.is_active is not None:
        plan.is_active = payload.is_active
    db.commit()
    db.refresh(plan)
    return _plan_to_out(plan)


# --- Member Subscriptions ---

@router.get("", response_model=list[MembershipOut])
def list_memberships(
    member_id: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    expire_overdue_memberships(db)
    stmt = select(Membership).order_by(Membership.created_at.desc())
    if current_member.role not in ("admin", "librarian"):
        stmt = stmt.where(Membership.member_id == current_member.id)
    elif member_id:
        stmt = stmt.where(Membership.member_id == member_id)
    if status_filter:
        stmt = stmt.where(Membership.status == status_filter)
    return [_membership_to_out(db, m) for m in db.scalars(stmt).all()]


@router.post("/assign", response_model=MembershipOut, status_code=status.HTTP_201_CREATED)
def assign_membership(
    payload: MembershipAssignRequest,
    _: Member = Depends(require_staff),
    db: Session = Depends(get_db),
):
    member = db.get(Member, payload.member_id)
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")

    plan = None
    if payload.plan_id:
        plan = db.get(MembershipPlan, payload.plan_id)
    elif payload.plan_slug:
        plan = db.scalar(select(MembershipPlan).where(MembershipPlan.slug == payload.plan_slug))
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Membership plan not found")

    # Cancel previous active memberships for this member
    existing_active = db.scalars(
        select(Membership).where(Membership.member_id == member.id, Membership.status == "active")
    ).all()
    for prev in existing_active:
        prev.status = "canceled"

    now = datetime.now(timezone.utc)
    days = payload.duration_days_override or plan.duration_days
    membership = Membership(
        member_id=member.id,
        plan_id=plan.id,
        status="active",
        started_at=now,
        expires_at=now + timedelta(days=days),
        auto_renew=payload.auto_renew,
        notes=payload.notes,
    )
    db.add(membership)
    db.commit()
    db.refresh(membership)
    return _membership_to_out(db, membership)


@router.patch("/{membership_id}", response_model=MembershipOut)
def update_membership(
    membership_id: str,
    payload: MembershipUpdateRequest,
    _: Member = Depends(require_staff),
    db: Session = Depends(get_db),
):
    m = db.get(Membership, membership_id)
    if not m:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Membership not found")

    if payload.plan_id is not None:
        plan = db.get(MembershipPlan, payload.plan_id)
        if not plan:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")
        m.plan_id = plan.id
    if payload.status is not None:
        m.status = payload.status
    if payload.auto_renew is not None:
        m.auto_renew = payload.auto_renew
    if payload.notes is not None:
        m.notes = payload.notes
    if payload.extend_days is not None:
        now = datetime.now(timezone.utc)
        base_dt = m.expires_at
        if base_dt is not None and base_dt.tzinfo is None:
            base_dt = base_dt.replace(tzinfo=timezone.utc)
        start = base_dt if (base_dt and base_dt > now) else now
        m.expires_at = start + timedelta(days=payload.extend_days)
        if m.status == "expired":
            m.status = "active"

    db.commit()
    db.refresh(m)
    return _membership_to_out(db, m)


@router.post("/{membership_id}/renew", response_model=MembershipOut)
def renew_membership(
    membership_id: str,
    _: Member = Depends(require_staff),
    db: Session = Depends(get_db),
):
    m = db.get(Membership, membership_id)
    if not m:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Membership not found")
    plan = db.get(MembershipPlan, m.plan_id)
    days = plan.duration_days if plan else 30
    now = datetime.now(timezone.utc)
    base_dt = m.expires_at
    if base_dt is not None and base_dt.tzinfo is None:
        base_dt = base_dt.replace(tzinfo=timezone.utc)
    start = base_dt if (base_dt and base_dt > now) else now
    m.expires_at = start + timedelta(days=days)
    m.status = "active"
    db.commit()
    db.refresh(m)
    return _membership_to_out(db, m)


@router.post("/expire-check")
def run_expire_check(
    _: Member = Depends(require_staff),
    db: Session = Depends(get_db),
):
    expired_count = expire_overdue_memberships(db)
    return {"expired_count": expired_count}
