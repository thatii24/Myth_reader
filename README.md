# ReadingLife

**ReadingLife** (branded *Odyssey Reader · The personal study*) is a local-first desktop Personal Book Reader for Windows. Your books stay on your own machine, with an optional self-hosted backend that adds member accounts, memberships, per-member reading progress, and an AI-assisted physical book scanner.

## Features

- **Local-first encrypted desktop study**: Tauri 2 desktop app with a Rust core; library data and book files are stored locally (Argon2id key derivation, HKDF, chunked XChaCha20-Poly1305 vault).
- **Optional member backend**: Python FastAPI + PostgreSQL API for member accounts, roles (`admin`, `librarian`, `member`) and JWT authentication.
- **Membership management**: add and remove members, assign membership plans (`free`, `standard`, `scholar`, `premium`), and manage the membership lifecycle (active, paused, expired, canceled, renew).
- **Accurate reading progress**: per-member progress tracked to two decimal places (`0.00%` – `100.00%`), with *highest page* and *unique pages* calculation modes, plus reading sessions and annotations.
- **Physical book scanner**: scan or upload pages of physical books, reorder pages, and forge them into a PDF that is added to the library.
- **Cloud AI enhancement & covers**: optional AI page enhancement and AI book-cover generation through **OpenAI**, **Google Gemini**, or **Replicate**, with a built-in local image fallback when no API key is configured.
- **Themes**: Night Sea and Parchment app themes, plus Sepia and OLED black reader themes.
- **Settings**: backend connection, AI provider and API keys (shown masked), scanner defaults, and library preferences.

## Architecture & Tech Stack

| Layer | Technology |
|---|---|
| Desktop shell | Tauri 2 (Rust) |
| UI | React 18 + TypeScript + Vite, Tailwind CSS, Framer Motion |
| Local storage | SQLite + encrypted file vault (Rust) |
| Backend API | Python FastAPI, SQLAlchemy 2.0, Alembic |
| Backend database | PostgreSQL 16 |
| Auth | Argon2 password hashing, JWT (HS256) |
| AI | OpenAI / Google Gemini / Replicate (optional), Pillow fallback |
| Installer | NSIS (Windows `.exe` installer) |

The detailed original design is in [docs/architecture-plan.md](docs/architecture-plan.md).

## Project Structure

```text
readingLife/
├── src/                      # React + TypeScript frontend
│   ├── components/ui/        # Shared UI (study rail, modals, book cards)
│   ├── data/                 # Sample study data
│   ├── features/             # Screens: unlock, home, library, detail, reader,
│   │                         #   scanner (+ AI scanner), members, annotations,
│   │                         #   search, settings (+ backend settings)
│   ├── lib/                  # Tauri IPC and backend API clients
│   └── store/                # Zustand app state
├── src-tauri/                # Tauri 2 / Rust desktop core
│   ├── src/                  # commands, crypto, db, vault, jobs
│   ├── capabilities/         # Tauri permission capabilities
│   └── tauri.conf.json       # App + NSIS bundle configuration
├── backend/                  # FastAPI + PostgreSQL backend
│   ├── app/                  # config, security, models, schemas, routers, services
│   ├── alembic/              # Database migrations
│   ├── tests/                # pytest suite
│   ├── docker-compose.yml    # Local PostgreSQL 16
│   ├── .env.example          # Template for backend/.env
│   └── README.md             # Backend-specific notes
├── public/assets/            # UI image assets
├── docs/                     # Architecture plan and documentation
├── .gitignore
└── README.md
```

## Prerequisites

- **Node.js** 20+ and npm
- **Rust** (stable) and a C/C++ toolchain for Tauri (Microsoft Visual Studio C++ Build Tools, or the MinGW-w64 toolchain)
- **WebView2** runtime (included with Windows 11)
- **Python** 3.11+ (for the backend)
- **Docker Desktop** (for PostgreSQL via `docker compose`) **or** a local **PostgreSQL 16** installation

## Quick Start

### 1. Frontend (browser dev mode)

```powershell
npm install
npm run dev
```

### 2. Desktop app (Tauri)

```powershell
npm install
npm run tauri dev      # run the desktop app in development
npx tauri build        # build reading-life.exe and the NSIS installer
```

Build outputs:

- `src-tauri/target/release/reading-life.exe`
- `src-tauri/target/release/bundle/nsis/ReadingLife_<version>_x64-setup.exe`

### 3. Backend + PostgreSQL

```powershell
cd backend
Copy-Item .env.example .env
# Edit .env and set POSTGRES_PASSWORD, DATABASE_URL, JWT_SECRET_KEY and DEFAULT_ADMIN_PASSWORD.

docker compose up -d                 # start PostgreSQL 16 (skip if using your own PostgreSQL)

python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt

alembic upgrade head
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- Interactive API docs: <http://127.0.0.1:8000/docs>
- The initial admin account is created on first startup **only if** `DEFAULT_ADMIN_PASSWORD` is set in `backend/.env`.
- In the desktop app, open **Settings → Backend & AI Settings** to connect to the backend, then sign in from the **Members** screen.

Run backend tests:

```powershell
cd backend
pytest -v
```

## AI Scanner Configuration

Choose the provider and add API keys in one of two ways:

1. **In the app**: Settings → Backend & AI Settings → select OpenAI, Gemini, or Replicate and paste the key. Keys are stored by the backend and only returned masked.
2. **In `backend/.env`**:

```dotenv
AI_PROVIDER="openai"      # openai | gemini | replicate
OPENAI_API_KEY=""
GEMINI_API_KEY=""
REPLICATE_API_KEY=""
```

If no key is configured, the scanner uses the built-in local enhancement and cover fallback.

## Security & Secrets

- **Never commit `backend/.env`** or any file containing passwords or API keys. Copy `backend/.env.example` and fill in your own values.
- Generate a strong JWT secret:
  ```powershell
  python -c "import secrets; print(secrets.token_urlsafe(48))"
  ```
- No secrets are hardcoded in the source:
  - `JWT_SECRET_KEY` is read from the environment. In development, if it is missing, a random temporary secret is generated for that run; with `APP_ENV=production` the server refuses to start without a strong secret.
  - The PostgreSQL password is read from `POSTGRES_PASSWORD` in `backend/.env`; `docker-compose.yml` will not start without it.
  - The initial admin password is read from `DEFAULT_ADMIN_PASSWORD`; no default password is shipped.
- The root `.gitignore` excludes `.env` files, key/certificate files (`*.pem`, `*.key`, `*.p12`, `*.pfx`), `node_modules/`, build output (`dist/`, `src-tauri/target/`), Python virtual environments and caches, local databases and vault files (`*.sqlite`, `*.db`, `*.rlv`, `vault/`, `storage/`), archives (`*.zip`), logs, and OS/IDE files.
- Before pushing, review what will be committed with `git status` and `git ls-files`.

## Documentation

- [Architecture Plan](docs/architecture-plan.md)
- [Backend README](backend/README.md)
