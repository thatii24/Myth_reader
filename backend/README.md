# ReadingLife Backend (FastAPI + PostgreSQL)

Full-featured backend for **ReadingLife**:
- Member accounts & JWT authentication (`admin`, `librarian`, `member`)
- Membership tiers & subscription lifecycle (`active`, `paused`, `expired`, `canceled`)
- Accurate per-member reading progress (`0.00%` – `100.00%`, supporting both `highest_page` and `unique_pages` modes)
- Physical book scanner pipeline with Cloud AI (**OpenAI**, **Google Gemini**, **Replicate**) + local Pillow fallback for page enhancement, AI cover generation, and real multi-page PDF forging
- App Settings API with masked API keys

## Quick Start on Windows (MSI)

### 1. Start PostgreSQL 16 (via Docker Desktop)
```powershell
cd D:\cursor\readingLife\backend
docker compose up -d
```
*(Or point `DATABASE_URL` in `.env` to your own local PostgreSQL 16 instance.)*

### 2. Create Python virtual environment & install dependencies
```powershell
cd D:\cursor\readingLife\backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Then edit .env: set POSTGRES_PASSWORD, DATABASE_URL, JWT_SECRET_KEY and DEFAULT_ADMIN_PASSWORD.
```

### 3. Run Alembic migrations
```powershell
alembic upgrade head
```

### 4. Start the FastAPI server
```powershell
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- Interactive API docs: `http://127.0.0.1:8000/docs`
- Initial admin login:
  - Email / Username: the `DEFAULT_ADMIN_EMAIL` / `DEFAULT_ADMIN_USERNAME` values in your `.env`
  - Password: the `DEFAULT_ADMIN_PASSWORD` you set in `.env` *(the admin is only created if this is set; change it later via `/api/auth/change-password`)*
- Secrets (`JWT_SECRET_KEY`, `POSTGRES_PASSWORD`, `DEFAULT_ADMIN_PASSWORD`, AI API keys) live only in `backend/.env`, which is git-ignored.

### 5. Run automated tests
```powershell
pytest -v
```
