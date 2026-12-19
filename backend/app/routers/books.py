from pathlib import Path
import shutil
import uuid
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import Book, Member
from ..schemas import BookCreate, BookOut, BookUpdate
from ..security import get_current_member, require_staff

router = APIRouter(prefix="/api/books", tags=["books"])


def _rel_media_url(path_str: str | None) -> str | None:
    if not path_str:
        return None
    return f"/media/{path_str.lstrip('/')}"


def book_to_out(book: Book) -> BookOut:
    return BookOut(
        id=book.id,
        title=book.title,
        author=book.author,
        isbn=book.isbn,
        description=book.description,
        total_pages=book.total_pages,
        file_path=book.file_path,
        cover_path=book.cover_path,
        file_url=_rel_media_url(book.file_path),
        cover_url=_rel_media_url(book.cover_path),
        source_type=book.source_type,
        created_by=book.created_by,
        created_at=book.created_at,
    )


@router.get("", response_model=list[BookOut])
def list_books(
    search: str | None = Query(default=None),
    source_type: str | None = Query(default=None),
    _: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    stmt = select(Book).order_by(Book.created_at.desc())
    if search:
        like = f"%{search.strip()}%"
        stmt = stmt.where(or_(Book.title.ilike(like), Book.author.ilike(like), Book.isbn.ilike(like)))
    if source_type:
        stmt = stmt.where(Book.source_type == source_type)
    return [book_to_out(b) for b in db.scalars(stmt).all()]


@router.post("", response_model=BookOut, status_code=status.HTTP_201_CREATED)
def create_book(
    payload: BookCreate,
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    book = Book(
        title=payload.title.strip(),
        author=payload.author.strip() or "Unknown Author",
        isbn=payload.isbn,
        description=payload.description,
        total_pages=payload.total_pages,
        source_type=payload.source_type,
        created_by=current_member.id,
    )
    db.add(book)
    db.commit()
    db.refresh(book)
    return book_to_out(book)


@router.post("/upload", response_model=BookOut, status_code=status.HTTP_201_CREATED)
def upload_book(
    title: str = Form(...),
    author: str = Form("Unknown Author"),
    total_pages: int = Form(1),
    isbn: str | None = Form(None),
    description: str = Form(""),
    file: UploadFile | None = File(None),
    cover: UploadFile | None = File(None),
    current_member: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    storage = settings.storage_path
    file_rel = None
    cover_rel = None

    if file and file.filename:
        ext = Path(file.filename).suffix or ".pdf"
        name = f"{uuid.uuid4().hex}{ext}"
        dest = storage / "books" / name
        with dest.open("wb") as out:
            shutil.copyfileobj(file.file, out)
        file_rel = f"books/{name}"

    if cover and cover.filename:
        ext = Path(cover.filename).suffix or ".png"
        name = f"{uuid.uuid4().hex}{ext}"
        dest = storage / "covers" / name
        with dest.open("wb") as out:
            shutil.copyfileobj(cover.file, out)
        cover_rel = f"covers/{name}"

    book = Book(
        title=title.strip(),
        author=author.strip() or "Unknown Author",
        isbn=isbn,
        description=description,
        total_pages=max(1, total_pages),
        file_path=file_rel,
        cover_path=cover_rel,
        source_type="upload",
        created_by=current_member.id,
    )
    db.add(book)
    db.commit()
    db.refresh(book)
    return book_to_out(book)


@router.get("/{book_id}", response_model=BookOut)
def get_book(
    book_id: str,
    _: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    book = db.get(Book, book_id)
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
    return book_to_out(book)


@router.patch("/{book_id}", response_model=BookOut)
def update_book(
    book_id: str,
    payload: BookUpdate,
    _: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    book = db.get(Book, book_id)
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
    if payload.title is not None:
        book.title = payload.title.strip()
    if payload.author is not None:
        book.author = payload.author.strip()
    if payload.isbn is not None:
        book.isbn = payload.isbn
    if payload.description is not None:
        book.description = payload.description
    if payload.total_pages is not None:
        book.total_pages = payload.total_pages
    db.commit()
    db.refresh(book)
    return book_to_out(book)


@router.delete("/{book_id}")
def delete_book(
    book_id: str,
    _: Member = Depends(require_staff),
    db: Session = Depends(get_db),
):
    book = db.get(Book, book_id)
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
    db.delete(book)
    db.commit()
    return {"status": "deleted", "book_id": book_id}
