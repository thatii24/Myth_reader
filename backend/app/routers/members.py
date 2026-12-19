from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Member, Membership, MembershipPlan
from ..schemas import MemberCreate, MemberOut, MemberUpdate
from ..security import get_current_member, hash_password, require_staff
from ..services.bootstrap import (
    build_member_out_dict,
    ensure_app_settings,
    expire_overdue_memberships,
)

router = APIRouter(prefix="/api/members", tags=["members"])


@router.get("", response_model=list[MemberOut])
def list_members(
    search: str | None = Query(default=None),
    role: str | None = Query(default=None),
    is_active: bool | None = Query(default=None),
    _: Member = Depends(require_staff),
    db: Session = Depends(get_db),
):
    expire_overdue_memberships(db)
    stmt = select(Member).order_by(Member.created_at.desc())
    if search:
        like = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Member.full_name.ilike(like),
                Member.email.ilike(like),
                Member.username.ilike(like),
            )
        )
    if role:
        stmt = stmt.where(Member.role == role)
    if is_active is not None:
        stmt = stmt.where(Member.is_active == is_active)

    members = db.scalars(stmt).all()
    return [MemberOut(**build_member_out_dict(db, m)) for m in members]


@router.post("", response_model=MemberOut, status_code=status.HTTP_201_CREATED)
def create_member(
    payload: MemberCreate,
    _: Member = Depends(require_staff),
    db: Session = Depends(get_db),
):
    email = payload.email.lower().strip()
    username = payload.username.lower().strip()
    existing = db.scalar(
        select(Member).where(or_(Member.email == email, Member.username == username))
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email or username already registered",
        )

    member = Member(
        email=email,
        username=username,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role=payload.role,
        is_active=payload.is_active,
    )
    db.add(member)
    db.flush()

    app_cfg = ensure_app_settings(db)
    target_slug = payload.plan_slug or app_cfg.default_membership_plan
    plan = db.scalar(select(MembershipPlan).where(MembershipPlan.slug == target_slug))
    if plan:
        now = datetime.now(timezone.utc)
        db.add(
            Membership(
                member_id=member.id,
                plan_id=plan.id,
                status="active",
                started_at=now,
                expires_at=now + timedelta(days=plan.duration_days),
                auto_renew=False,
                notes="Assigned upon member creation",
            )
        )

    db.commit()
    db.refresh(member)
    return MemberOut(**build_member_out_dict(db, member))


@router.get("/{member_id}", response_model=MemberOut)
def get_member(
    member_id: str,
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    if current_member.id != member_id and current_member.role not in ("admin", "librarian"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    member = db.get(Member, member_id)
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")
    return MemberOut(**build_member_out_dict(db, member))


@router.patch("/{member_id}", response_model=MemberOut)
def update_member(
    member_id: str,
    payload: MemberUpdate,
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    is_staff = current_member.role in ("admin", "librarian")
    if current_member.id != member_id and not is_staff:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    member = db.get(Member, member_id)
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")

    if payload.email is not None:
        new_email = payload.email.lower().strip()
        dup = db.scalar(select(Member).where(Member.email == new_email, Member.id != member_id))
        if dup:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already in use")
        member.email = new_email

    if payload.username is not None:
        new_user = payload.username.lower().strip()
        dup = db.scalar(select(Member).where(Member.username == new_user, Member.id != member_id))
        if dup:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Username already in use")
        member.username = new_user

    if payload.full_name is not None:
        member.full_name = payload.full_name.strip()
    if payload.avatar_url is not None:
        member.avatar_url = payload.avatar_url
    if payload.password is not None:
        member.password_hash = hash_password(payload.password)

    if is_staff:
        if payload.role is not None:
            member.role = payload.role
        if payload.is_active is not None:
            member.is_active = payload.is_active

    db.commit()
    db.refresh(member)
    return MemberOut(**build_member_out_dict(db, member))


@router.delete("/{member_id}", status_code=status.HTTP_200_OK)
def delete_member(
    member_id: str,
    current_member: Member = Depends(require_staff),
    db: Session = Depends(get_db),
):
    if current_member.id == member_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot delete your own active account",
        )
    member = db.get(Member, member_id)
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")
    db.delete(member)
    db.commit()
    return {"status": "deleted", "member_id": member_id}
