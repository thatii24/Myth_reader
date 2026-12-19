from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Member, Membership, MembershipPlan
from ..schemas import (
    ChangePasswordRequest,
    LoginRequest,
    MemberOut,
    RegisterRequest,
    TokenResponse,
)
from ..security import create_access_token, get_current_member, hash_password, verify_password
from ..services.bootstrap import (
    build_member_out_dict,
    ensure_app_settings,
    expire_overdue_memberships,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    username = payload.username.lower().strip()

    existing = db.scalar(
        select(Member).where(or_(Member.email == email, Member.username == username))
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A member with that email or username already exists",
        )

    member = Member(
        email=email,
        username=username,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role="member",
        is_active=True,
        last_login_at=datetime.now(timezone.utc),
    )
    db.add(member)
    db.flush()

    app_cfg = ensure_app_settings(db)
    default_plan = db.scalar(
        select(MembershipPlan).where(MembershipPlan.slug == app_cfg.default_membership_plan)
    ) or db.scalar(select(MembershipPlan).where(MembershipPlan.slug == "free"))

    if default_plan:
        now = datetime.now(timezone.utc)
        db.add(
            Membership(
                member_id=member.id,
                plan_id=default_plan.id,
                status="active",
                started_at=now,
                expires_at=now + timedelta(days=default_plan.duration_days),
                auto_renew=False,
                notes="Auto-assigned on registration",
            )
        )

    db.commit()
    db.refresh(member)

    token = create_access_token(member.id, member.role)
    return TokenResponse(access_token=token, member=MemberOut(**build_member_out_dict(db, member)))


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    expire_overdue_memberships(db)
    ident = payload.identifier.lower().strip()
    member = db.scalar(
        select(Member).where(or_(Member.email == ident, Member.username == ident))
    )
    if member is None or not verify_password(payload.password, member.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/username or password",
        )
    if not member.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This member account is deactivated",
        )

    member.last_login_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(member)

    token = create_access_token(member.id, member.role)
    return TokenResponse(access_token=token, member=MemberOut(**build_member_out_dict(db, member)))


@router.get("/me", response_model=MemberOut)
def get_me(
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    expire_overdue_memberships(db)
    return MemberOut(**build_member_out_dict(db, current_member))


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_member.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )
    current_member.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"status": "ok", "message": "Password updated successfully"}
