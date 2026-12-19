from datetime import datetime, timedelta, timezone
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageDraw
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.config import settings
from app.database import Base, get_db
from app.main import create_app
from app.models import Membership
from app.services.bootstrap import seed_defaults


def _make_sample_page_png(label: str) -> bytes:
    img = Image.new("RGB", (600, 800), (235, 228, 212))
    draw = ImageDraw.Draw(img)
    draw.rectangle([30, 30, 570, 770], outline=(80, 70, 60), width=3)
    draw.text((80, 120), f"Sample Physical Book Page: {label}", fill=(35, 30, 25))
    draw.text((80, 180), "The sea keeps its own ledger of tides and stars.", fill=(55, 50, 45))
    buf = BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture()
def client_and_db(tmp_path: Path):
    db_file = tmp_path / "test_readinglife.sqlite"
    storage_dir = tmp_path / "storage"
    settings.storage_dir = str(storage_dir)
    _ = settings.storage_path

    test_engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    db = TestingSessionLocal()
    seed_defaults(db)
    db.close()

    app = create_app(init_db_on_startup=False)

    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as client:
        yield client, TestingSessionLocal, storage_dir


def _login(client: TestClient, identifier: str, password: str) -> dict[str, str]:
    resp = client.post("/api/auth/login", json={"identifier": identifier, "password": password})
    assert resp.status_code == 200, resp.text
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_auth_and_member_crud(client_and_db):
    client, _, _ = client_and_db
    admin_headers = _login(client, "admin", settings.default_admin_password)

    # /api/auth/me
    me = client.get("/api/auth/me", headers=admin_headers)
    assert me.status_code == 200
    assert me.json()["role"] == "admin"

    # Admin creates a new member account
    create_resp = client.post(
        "/api/members",
        headers=admin_headers,
        json={
            "email": "nimali@example.com",
            "username": "nimali",
            "full_name": "Nimali Perera",
            "password": "ReaderPassword123!",
            "role": "member",
            "plan_slug": "standard",
        },
    )
    assert create_resp.status_code == 201, create_resp.text
    member = create_resp.json()
    assert member["email"] == "nimali@example.com"
    assert member["active_membership"]["plan_slug"] == "standard"

    # Member can log in with created account
    member_headers = _login(client, "nimali@example.com", "ReaderPassword123!")
    assert client.get("/api/auth/me", headers=member_headers).status_code == 200

    # List & update member
    members_list = client.get("/api/members", headers=admin_headers).json()
    assert any(m["id"] == member["id"] for m in members_list)

    patch_resp = client.patch(
        f"/api/members/{member['id']}",
        headers=admin_headers,
        json={"full_name": "Nimali K. Perera"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["full_name"] == "Nimali K. Perera"

    # Remove member
    del_resp = client.delete(f"/api/members/{member['id']}", headers=admin_headers)
    assert del_resp.status_code == 200
    assert client.get(f"/api/members/{member['id']}", headers=admin_headers).status_code == 404


def test_membership_plans_and_lifecycle(client_and_db):
    client, SessionLocal, _ = client_and_db
    admin_headers = _login(client, "admin", settings.default_admin_password)

    # Seeded plans exist
    plans = client.get("/api/memberships/plans").json()
    slugs = {p["slug"] for p in plans}
    assert {"free", "standard", "scholar", "premium"}.issubset(slugs)

    # Create a custom plan
    new_plan = client.post(
        "/api/memberships/plans",
        headers=admin_headers,
        json={
            "slug": "family",
            "name": "Family Study",
            "max_books": 250,
            "ai_credits_per_month": 80,
            "duration_days": 30,
            "price_cents": 1499,
            "features": ["Shared family shelf", "80 AI credits"],
        },
    )
    assert new_plan.status_code == 201, new_plan.text

    # Register a member and upgrade/pause/renew/expire membership
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "kasun@example.com",
            "username": "kasun",
            "full_name": "Kasun Silva",
            "password": "Password123!",
        },
    )
    assert reg.status_code == 201
    member_id = reg.json()["member"]["id"]

    assigned = client.post(
        "/api/memberships/assign",
        headers=admin_headers,
        json={"member_id": member_id, "plan_slug": "scholar", "auto_renew": True},
    )
    assert assigned.status_code == 201
    m_id = assigned.json()["id"]
    assert assigned.json()["status"] == "active"

    paused = client.patch(
        f"/api/memberships/{m_id}",
        headers=admin_headers,
        json={"status": "paused"},
    )
    assert paused.status_code == 200
    assert paused.json()["status"] == "paused"

    renewed = client.post(f"/api/memberships/{m_id}/renew", headers=admin_headers)
    assert renewed.status_code == 200
    assert renewed.json()["status"] == "active"

    # Force expiration in past and test auto-expire
    db = SessionLocal()
    m_row = db.get(Membership, m_id)
    m_row.expires_at = datetime.now(timezone.utc) - timedelta(days=2)
    db.commit()
    db.close()

    exp = client.post("/api/memberships/expire-check", headers=admin_headers)
    assert exp.status_code == 200
    assert exp.json()["expired_count"] >= 1


def test_accurate_reading_progress_math(client_and_db):
    client, _, _ = client_and_db
    admin_headers = _login(client, "admin", settings.default_admin_password)

    # Create a 240-page book
    book = client.post(
        "/api/books",
        headers=admin_headers,
        json={"title": "The Saltbound Atlas", "author": "E. Vance", "total_pages": 240},
    ).json()
    book_id = book["id"]

    # Page 37 of 240 => 15.42% (highest_page mode)
    p1 = client.put(
        f"/api/progress/{book_id}",
        headers=admin_headers,
        json={"current_page": 37, "reading_seconds_delta": 600, "calculation_mode": "highest_page"},
    )
    assert p1.status_code == 200, p1.text
    assert p1.json()["percentage"] == 15.42
    assert p1.json()["status"] == "reading"

    # Unique pages mode: visited 12 unique pages out of 240 => 5.00%
    p2 = client.put(
        f"/api/progress/{book_id}",
        headers=admin_headers,
        json={
            "current_page": 12,
            "visited_pages": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
            "calculation_mode": "unique_pages",
        },
    )
    assert p2.status_code == 200
    # Previously visited page 37 + pages 1..12 = 13 unique pages => 13/240 = 5.42%
    assert p2.json()["visited_pages_count"] == 13
    assert p2.json()["percentage"] == 5.42

    # Completion at page 240 => 100.00% & status completed
    p3 = client.put(
        f"/api/progress/{book_id}",
        headers=admin_headers,
        json={"current_page": 240, "calculation_mode": "highest_page"},
    )
    assert p3.status_code == 200
    assert p3.json()["percentage"] == 100.0
    assert p3.json()["status"] == "completed"


def test_physical_book_scanner_ai_and_pdf_forge(client_and_db):
    client, _, storage_dir = client_and_db
    admin_headers = _login(client, "admin", settings.default_admin_password)

    # 1. Create scan session
    sess = client.post(
        "/api/scanner/sessions",
        headers=admin_headers,
        json={
            "title": "Field Notes of Taprobane",
            "author": "A. Wijesinghe",
            "description": "Scanned physical monograph on maritime botany.",
        },
    )
    assert sess.status_code == 201, sess.text
    session_id = sess.json()["id"]

    # 2. Upload two sample PNG pages
    p1_bytes = _make_sample_page_png("Page 1")
    p2_bytes = _make_sample_page_png("Page 2")
    upload = client.post(
        f"/api/scanner/sessions/{session_id}/pages",
        headers=admin_headers,
        files=[
            ("files", ("page1.png", p1_bytes, "image/png")),
            ("files", ("page2.png", p2_bytes, "image/png")),
        ],
    )
    assert upload.status_code == 200, upload.text
    assert len(upload.json()["pages"]) == 2

    # 3. Enhance all pages (uses local Pillow fallback cleanly when no API key is configured)
    enhanced = client.post(
        f"/api/scanner/sessions/{session_id}/enhance",
        headers=admin_headers,
        json={"lift_shadows": True, "sharpen_print": True},
    )
    assert enhanced.status_code == 200, enhanced.text
    assert all(p["status"] == "enhanced" and p["enhanced_url"] for p in enhanced.json()["pages"])

    # 4. Generate AI book cover (local clothbound studio fallback when no API key is set)
    covered = client.post(
        f"/api/scanner/sessions/{session_id}/generate-cover",
        headers=admin_headers,
        json={"style": "classic clothbound edition with gold foil"},
    )
    assert covered.status_code == 200, covered.text
    assert covered.json()["cover_url"] is not None

    # 5. Forge real PDF & verify book entry + PDF magic header
    forged = client.post(
        f"/api/scanner/sessions/{session_id}/forge-pdf",
        headers=admin_headers,
        json={"use_enhanced": True, "dpi": 300},
    )
    assert forged.status_code == 200, forged.text
    book = forged.json()
    assert book["source_type"] == "scan"
    assert book["total_pages"] == 3  # 1 generated cover + 2 scanned pages
    assert book["file_path"] is not None

    pdf_file = storage_dir / book["file_path"]
    assert pdf_file.exists()
    assert pdf_file.read_bytes().startswith(b"%PDF-")


def test_app_settings_and_key_masking(client_and_db):
    client, _, _ = client_and_db
    admin_headers = _login(client, "admin", settings.default_admin_password)

    initial = client.get("/api/settings", headers=admin_headers)
    assert initial.status_code == 200
    assert initial.json()["progress_calculation_mode"] == "highest_page"

    updated = client.put(
        "/api/settings",
        headers=admin_headers,
        json={
            "library_name": "Test Personal Archive",
            "progress_calculation_mode": "unique_pages",
            "ai_provider": "gemini",
            "openai_api_key": "sk-test-1234567890abcdef",
            "gemini_api_key": "AIzaSyTestKey987654321",
            "scanner_default_dpi": 600,
        },
    )
    assert updated.status_code == 200, updated.text
    data = updated.json()
    assert data["library_name"] == "Test Personal Archive"
    assert data["progress_calculation_mode"] == "unique_pages"
    assert data["ai_provider"] == "gemini"
    assert data["scanner_default_dpi"] == 600
    assert data["has_openai_key"] is True
    assert data["has_gemini_key"] is True
    assert "sk-test-1234567890abcdef" not in data["openai_api_key_masked"]
    assert data["openai_api_key_masked"].startswith("sk-t")
    assert data["openai_api_key_masked"].endswith("cdef")
