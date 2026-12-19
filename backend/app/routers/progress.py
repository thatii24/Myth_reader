from datetime import datetime, timezone
import json
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Annotation, Book, Member, Membership, ReadingProgress, ReadingSession
from ..schemas import (
    AnnotationCreate,
    AnnotationOut,
    LibraryStatsOut,
    ProgressUpdateRequest,
    ReadingProgressOut,
    ReadingSessionCreate,
)
from ..security import get_current_member, require_staff
from ..services.bootstrap import calculate_accurate_percentage, ensure_app_settings

router = APIRouter(prefix="/api/progress", tags=["progress"])


def _progress_to_out(db: Session, p: ReadingProgress, mode: str) -> ReadingProgressOut:
    book = db.get(Book, p.book_id)
    try:
        visited = json.loads(p.visited_pages_json) if p.visited_pages_json else []
    except json.JSONDecodeError:
        visited = []
    return ReadingProgressOut(
        id=p.id,
        member_id=p.member_id,
        book_id=p.book_id,
        book_title=book.title if book else None,
        book_author=book.author if book else None,
        current_page=p.current_page,
        highest_page=p.highest_page,
        total_pages=p.total_pages,
        visited_pages_count=len(set(visited)),
        percentage=round(float(p.percentage), 2),
        status=p.status,
        total_reading_seconds=p.total_reading_seconds,
        last_read_at=p.last_read_at,
        calculation_mode=mode,
    )


@router.get("", response_model=list[ReadingProgressOut])
def list_progress(
    member_id: str | None = Query(default=None),
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    app_cfg = ensure_app_settings(db)
    target_member_id = current_member.id
    if member_id and current_member.role in ("admin", "librarian"):
        target_member_id = member_id
    elif member_id and member_id != current_member.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot view another member's progress")

    rows = db.scalars(
        select(ReadingProgress)
        .where(ReadingProgress.member_id == target_member_id)
        .order_by(ReadingProgress.updated_at.desc())
    ).all()
    return [_progress_to_out(db, r, app_cfg.progress_calculation_mode) for r in rows]


@router.put("/{book_id}", response_model=ReadingProgressOut)
def update_progress(
    book_id: str,
    payload: ProgressUpdateRequest,
    member_id: str | None = Query(default=None),
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    book = db.get(Book, book_id)
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")

    target_member_id = current_member.id
    if member_id and current_member.role in ("admin", "librarian"):
        target_member_id = member_id
    elif member_id and member_id != current_member.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot update another member's progress")

    app_cfg = ensure_app_settings(db)
    mode = payload.calculation_mode or app_cfg.progress_calculation_mode

    record = db.scalar(
        select(ReadingProgress).where(
            ReadingProgress.member_id == target_member_id,
            ReadingProgress.book_id == book_id,
        )
    )
    total_pages = payload.total_pages or book.total_pages or 1
    if payload.total_pages and payload.total_pages != book.total_pages:
        book.total_pages = payload.total_pages

    clamped_page = max(0, min(payload.current_page, total_pages))

    if record is None:
        visited: set[int] = set()
        if payload.visited_pages:
            visited.update(p for p in payload.visited_pages if 1 <= p <= total_pages)
        if clamped_page >= 1:
            visited.add(clamped_page)
        highest_page = clamped_page
        pct, reading_status = calculate_accurate_percentage(
            highest_page=highest_page,
            visited_pages=visited,
            total_pages=total_pages,
            mode=mode,
        )
        record = ReadingProgress(
            member_id=target_member_id,
            book_id=book_id,
            current_page=clamped_page,
            highest_page=highest_page,
            total_pages=total_pages,
            visited_pages_json=json.dumps(sorted(visited)),
            percentage=pct,
            status=reading_status,
            total_reading_seconds=payload.reading_seconds_delta,
            last_read_at=datetime.now(timezone.utc),
        )
        db.add(record)
    else:
        try:
            visited = set(json.loads(record.visited_pages_json) if record.visited_pages_json else [])
        except json.JSONDecodeError:
            visited = set()
        if payload.visited_pages:
            visited.update(p for p in payload.visited_pages if 1 <= p <= total_pages)
        if clamped_page >= 1:
            visited.add(clamped_page)

        record.total_pages = total_pages
        record.current_page = clamped_page
        record.highest_page = min(total_pages, max(record.highest_page, clamped_page))
        record.visited_pages_json = json.dumps(sorted(visited))
        pct, reading_status = calculate_accurate_percentage(
            highest_page=record.highest_page,
            visited_pages=visited,
            total_pages=total_pages,
            mode=mode,
        )
        record.percentage = pct
        record.status = reading_status
        record.total_reading_seconds += payload.reading_seconds_delta
        record.last_read_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(record)
    return _progress_to_out(db, record, mode)


@router.post("/sessions", status_code=status.HTTP_201_CREATED)
def log_reading_session(
    payload: ReadingSessionCreate,
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    book = db.get(Book, payload.book_id)
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")

    now = datetime.now(timezone.utc)
    sess = ReadingSession(
        member_id=current_member.id,
        book_id=payload.book_id,
        start_page=payload.start_page,
        end_page=payload.end_page,
        duration_seconds=payload.duration_seconds,
        started_at=now,
        ended_at=now,
    )
    db.add(sess)

    # Also update aggregate reading progress
    visited_range = list(range(min(payload.start_page, payload.end_page), max(payload.start_page, payload.end_page) + 1))
    db.commit()
    update_progress(
        book_id=payload.book_id,
        payload=ProgressUpdateRequest(
            current_page=payload.end_page,
            reading_seconds_delta=payload.duration_seconds,
            visited_pages=visited_range,
        ),
        member_id=None,
        current_member=current_member,
        db=db,
    )
    return {"status": "logged", "session_id": sess.id}


@router.get("/annotations", response_model=list[AnnotationOut])
def list_annotations(
    book_id: str | None = Query(default=None),
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    stmt = select(Annotation).where(Annotation.member_id == current_member.id).order_by(Annotation.created_at.desc())
    if book_id:
        stmt = stmt.where(Annotation.book_id == book_id)
    return list(db.scalars(stmt).all())


@router.post("/annotations", response_model=AnnotationOut, status_code=status.HTTP_201_CREATED)
def create_annotation(
    payload: AnnotationCreate,
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    if not db.get(Book, payload.book_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
    ann = Annotation(
        member_id=current_member.id,
        book_id=payload.book_id,
        page_number=payload.page_number,
        quote=payload.quote,
        note=payload.note,
        color=payload.color,
    )
    db.add(ann)
    db.commit()
    db.refresh(ann)
    return ann


@router.get("/stats", response_model=LibraryStatsOut)
def get_library_stats(
    _: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    total_members = db.scalar(select(func.count(Member.id))) or 0
    active_memberships = (
        db.scalar(select(func.count(Membership.id)).where(Membership.status == "active")) or 0
    )
    total_books = db.scalar(select(func.count(Book.id))) or 0
    scanned_books = db.scalar(select(func.count(Book.id)).where(Book.source_type == "scan")) or 0
    completed_count = (
        db.scalar(select(func.count(ReadingProgress.id)).where(ReadingProgress.status == "completed"))
        or 0
    )
    avg_pct = db.scalar(select(func.avg(ReadingProgress.percentage))) or 0.0
    total_sec = db.scalar(select(func.sum(ReadingProgress.total_reading_seconds))) or 0

    return LibraryStatsOut(
        total_members=int(total_members),
        active_memberships=int(active_memberships),
        total_books=int(total_books),
        scanned_books=int(scanned_books),
        completed_books_count=int(completed_count),
        average_completion_percentage=round(float(avg_pct), 2),
        total_reading_seconds=int(total_sec),
    )
