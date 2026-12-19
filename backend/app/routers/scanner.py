from pathlib import Path
import uuid
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from PIL import Image
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import Book, Member, ScanPage, ScanSession
from ..schemas import (
    BookOut,
    ForgePdfRequest,
    GenerateCoverRequest,
    ScanEnhanceRequest,
    ScanPageOut,
    ScanReorderRequest,
    ScanSessionCreate,
    ScanSessionOut,
)
from ..security import get_current_member
from ..services.ai_service import enhance_scan_page, generate_book_cover
from ..services.bootstrap import ensure_app_settings
from ..services.pdf_service import forge_pages_to_pdf
from .books import book_to_out

router = APIRouter(prefix="/api/scanner", tags=["scanner"])


def _media_url(rel: str | None) -> str | None:
    if not rel:
        return None
    return f"/media/{rel.lstrip('/')}"


def _page_to_out(p: ScanPage) -> ScanPageOut:
    return ScanPageOut(
        id=p.id,
        session_id=p.session_id,
        page_order=p.page_order,
        original_url=_media_url(p.original_path) or "",
        enhanced_url=_media_url(p.enhanced_path),
        status=p.status,
        enhancement_provider=p.enhancement_provider,
        enhancement_notes=p.enhancement_notes,
        width=p.width,
        height=p.height,
        created_at=p.created_at,
    )


def _session_to_out(db: Session, sess: ScanSession) -> ScanSessionOut:
    pages = db.scalars(
        select(ScanPage).where(ScanPage.session_id == sess.id).order_by(ScanPage.page_order.asc())
    ).all()
    return ScanSessionOut(
        id=sess.id,
        member_id=sess.member_id,
        title=sess.title,
        author=sess.author,
        isbn=sess.isbn,
        description=sess.description,
        status=sess.status,
        cover_url=_media_url(sess.cover_path),
        cover_prompt=sess.cover_prompt,
        cover_provider=sess.cover_provider,
        output_book_id=sess.output_book_id,
        pages=[_page_to_out(p) for p in pages],
        created_at=sess.created_at,
    )


def _get_owned_session(db: Session, session_id: str, member: Member) -> ScanSession:
    sess = db.get(ScanSession, session_id)
    if not sess:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan session not found")
    if sess.member_id != member.id and member.role not in ("admin", "librarian"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    return sess


@router.get("/sessions", response_model=list[ScanSessionOut])
def list_scan_sessions(
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    stmt = select(ScanSession).order_by(ScanSession.created_at.desc())
    if current_member.role not in ("admin", "librarian"):
        stmt = stmt.where(ScanSession.member_id == current_member.id)
    return [_session_to_out(db, s) for s in db.scalars(stmt).all()]


@router.post("/sessions", response_model=ScanSessionOut, status_code=status.HTTP_201_CREATED)
def create_scan_session(
    payload: ScanSessionCreate,
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    sess = ScanSession(
        member_id=current_member.id,
        title=payload.title.strip(),
        author=payload.author.strip() or "Unknown Author",
        isbn=payload.isbn,
        description=payload.description,
        status="draft",
    )
    db.add(sess)
    db.commit()
    db.refresh(sess)
    return _session_to_out(db, sess)


@router.get("/sessions/{session_id}", response_model=ScanSessionOut)
def get_scan_session(
    session_id: str,
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    sess = _get_owned_session(db, session_id, current_member)
    return _session_to_out(db, sess)


@router.post("/sessions/{session_id}/pages", response_model=ScanSessionOut)
async def upload_scan_pages(
    session_id: str,
    files: list[UploadFile] = File(...),
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    sess = _get_owned_session(db, session_id, current_member)
    storage = settings.storage_path
    existing_pages = db.scalars(
        select(ScanPage).where(ScanPage.session_id == sess.id).order_by(ScanPage.page_order.asc())
    ).all()
    next_order = (existing_pages[-1].page_order + 1) if existing_pages else 1

    for upload in files:
        content = await upload.read()
        if not content:
            continue
        ext = Path(upload.filename or "page.png").suffix.lower() or ".png"
        if ext not in (".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff"):
            ext = ".png"
        filename = f"{sess.id}_{uuid.uuid4().hex}{ext}"
        rel_path = f"scans/raw/{filename}"
        abs_path = storage / rel_path
        abs_path.write_bytes(content)

        width, height = None, None
        try:
            with Image.open(abs_path) as im:
                width, height = im.size
        except Exception:
            pass

        page = ScanPage(
            session_id=sess.id,
            page_order=next_order,
            original_path=rel_path,
            status="raw",
            width=width,
            height=height,
        )
        db.add(page)
        next_order += 1

    db.commit()
    return _session_to_out(db, sess)


@router.put("/sessions/{session_id}/reorder", response_model=ScanSessionOut)
def reorder_scan_pages(
    session_id: str,
    payload: ScanReorderRequest,
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    sess = _get_owned_session(db, session_id, current_member)
    pages = {
        p.id: p
        for p in db.scalars(select(ScanPage).where(ScanPage.session_id == sess.id)).all()
    }
    for idx, pid in enumerate(payload.page_ids, start=1):
        if pid in pages:
            pages[pid].page_order = idx
    db.commit()
    return _session_to_out(db, sess)


@router.delete("/sessions/{session_id}/pages/{page_id}", response_model=ScanSessionOut)
def delete_scan_page(
    session_id: str,
    page_id: str,
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    sess = _get_owned_session(db, session_id, current_member)
    page = db.get(ScanPage, page_id)
    if not page or page.session_id != sess.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan page not found")
    db.delete(page)
    db.commit()
    return _session_to_out(db, sess)


@router.post("/sessions/{session_id}/enhance", response_model=ScanSessionOut)
async def enhance_session_pages(
    session_id: str,
    payload: ScanEnhanceRequest,
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    sess = _get_owned_session(db, session_id, current_member)
    app_cfg = ensure_app_settings(db)
    storage = settings.storage_path

    pages = db.scalars(
        select(ScanPage).where(ScanPage.session_id == sess.id).order_by(ScanPage.page_order.asc())
    ).all()
    if payload.page_ids:
        target_ids = set(payload.page_ids)
        pages = [p for p in pages if p.id in target_ids]

    if not pages:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No pages to enhance")

    for page in pages:
        src = storage / page.original_path
        if not src.exists():
            page.status = "failed"
            page.enhancement_notes = "Source scan image missing on disk"
            continue
        out_rel = f"scans/enhanced/{page.id}_enhanced.png"
        out_abs = storage / out_rel
        provider_used, note = await enhance_scan_page(
            src,
            out_abs,
            app_settings=app_cfg,
            provider_override=payload.provider,
            lift_shadows=payload.lift_shadows,
            sharpen_print=payload.sharpen_print,
            grayscale=payload.grayscale,
        )
        page.enhanced_path = out_rel
        page.status = "enhanced"
        page.enhancement_provider = provider_used
        page.enhancement_notes = note

    sess.status = "enhanced"
    db.commit()
    return _session_to_out(db, sess)


@router.post("/sessions/{session_id}/generate-cover", response_model=ScanSessionOut)
async def generate_session_cover(
    session_id: str,
    payload: GenerateCoverRequest,
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    sess = _get_owned_session(db, session_id, current_member)
    app_cfg = ensure_app_settings(db)
    storage = settings.storage_path

    cover_rel = f"covers/scan_{sess.id}.png"
    cover_abs = storage / cover_rel
    provider_used, prompt_used = await generate_book_cover(
        cover_abs,
        title=sess.title,
        author=sess.author,
        description=sess.description,
        prompt_override=payload.prompt,
        style_override=payload.style,
        app_settings=app_cfg,
        provider_override=payload.provider,
    )
    sess.cover_path = cover_rel
    sess.cover_prompt = prompt_used
    sess.cover_provider = provider_used
    db.commit()
    return _session_to_out(db, sess)


@router.post("/sessions/{session_id}/forge-pdf", response_model=BookOut)
def forge_session_pdf(
    session_id: str,
    payload: ForgePdfRequest,
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    sess = _get_owned_session(db, session_id, current_member)
    app_cfg = ensure_app_settings(db)
    storage = settings.storage_path

    pages = db.scalars(
        select(ScanPage).where(ScanPage.session_id == sess.id).order_by(ScanPage.page_order.asc())
    ).all()
    if not pages:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Upload at least one scanned page before forging a PDF",
        )

    page_paths: list[Path] = []
    for p in pages:
        chosen = p.enhanced_path if (payload.use_enhanced and p.enhanced_path) else p.original_path
        page_paths.append(storage / chosen)

    cover_abs = (storage / sess.cover_path) if sess.cover_path else None
    pdf_rel = f"books/scan_{sess.id}.pdf"
    pdf_abs = storage / pdf_rel

    dpi = payload.dpi or app_cfg.scanner_default_dpi or 300
    total_written, _ = forge_pages_to_pdf(page_paths, pdf_abs, dpi=dpi, cover_path=cover_abs)

    book = Book(
        title=(payload.title or sess.title).strip(),
        author=(payload.author or sess.author).strip() or "Unknown Author",
        isbn=sess.isbn,
        description=sess.description or "Digitized via ReadingLife Physical Book Scanner",
        total_pages=total_written,
        file_path=pdf_rel,
        cover_path=sess.cover_path,
        source_type="scan",
        created_by=current_member.id,
    )
    db.add(book)
    db.flush()

    sess.output_book_id = book.id
    sess.status = "forged"
    db.commit()
    db.refresh(book)
    return book_to_out(book)
