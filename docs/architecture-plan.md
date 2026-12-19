# Personal Book Reader (ReadingLife): Architecture Plan

Local-first desktop app where your books stay on your machine, providing the strongest security position. A cloud or mobile sync layer can come later without a redesign.

---

## 1. Recommended Stack

| Layer | Choice | Why |
|---|---|---|
| App shell | Tauri 2 (Rust) | Small and fast, with a much tighter security model than Electron |
| UI | React + TypeScript + Vite | Large ecosystem, easy to grow over time |
| Styling/motion | Tailwind + Framer Motion + GSAP | Premium animations and smooth transitions |
| PDF rendering | PDF.js (start), PDFium (later, for speed) | Reliable, with text layer for search and selection |
| Page-turn effect | StPageFlip first, then custom Three.js/WebGL shader | Realistic curl, shadows, paper thickness |
| Database | SQLite (SQLCipher, encrypted) | Local, fast, one file, encrypted |
| Search | SQLite FTS5 | Full-text search across all books |
| Scan/OCR pipeline | OpenCV + Tesseract/PaddleOCR (Python sidecar or Rust) | Fits computer vision focus |
| State | Zustand + TanStack Query | Simple and predictable |

---

## 2. System Architecture

```text
┌─────────────────────────────────────────────────────┐
│                   UI LAYER (React)                  │
│  Library · Reader · Scanner · Notes · Settings      │
├─────────────────────────────────────────────────────┤
│              APPLICATION LAYER (TS)                 │
│  Reader engine · Page-flip engine · Annotation svc  │
│  Theme engine · Search svc · Import svc             │
├──────────────────────┬──────────────────────────────┤
│  RENDER WORKERS      │   TAURI IPC (typed commands) │
│  PDF.js worker       ├──────────────────────────────┤
│  OCR/thumbnail jobs  │      CORE LAYER (Rust)       │
│                      │  Crypto · File vault · DB    │
│                      │  Job queue · Backup · Auth   │
├──────────────────────┴──────────────────────────────┤
│  STORAGE: encrypted SQLite + encrypted file vault   │
└─────────────────────────────────────────────────────┘
        Optional later: AI sidecar (local models)
```

**Key rule:** the UI never touches the filesystem or keys directly. It only calls narrow, typed Rust commands.

---

## 3. Core Modules

### A. Library
- Shelf view with realistic book covers and spine view, plus grid and list modes
- Auto-extract cover, title, and metadata on import
- Collections, tags, "Continue reading", reading stats

### B. Reader
- Modes: single page, two-page spread, continuous scroll, focus mode
- Realistic page curl with paper texture, soft shadow, and optional page-turn sound
- Reading themes: Paper, Sepia, Night, OLED black
- Text selection, highlights in multiple colors, notes, bookmarks
- Remembers last page and zoom per book
- Keyboard-first controls, plus trackpad and touch gestures
- In-book and global search

### C. Physical Book Scanner
- Import photos from your phone or a scanner
- Page detection with edge detection and contours (OpenCV)
- Perspective correction and page dewarping for curved pages
- Cleanup: shadow removal, adaptive thresholding, deskew
- OCR produces a searchable text layer
- Assemble into a PDF stored in the vault
- Later: phone companion could capture pages directly over local Wi-Fi

### D. Notes and Annotations
- Stored separately from the PDF, so originals are never modified
- Export to Markdown

### E. Optional AI Layer (Later)
- Local-only summaries, "ask this book" Q&A, and semantic search with embeddings
- Cloud AI would be opt-in only, because it means sending book content out

---

## 4. Data Model (SQLite)

```sql
books(id, title, author, cover_path, file_id, type[pdf|scan], pages,
      added_at, last_opened_at, progress, checksum)
files(id, vault_path, size, mime, sha256, encrypted_nonce)
annotations(id, book_id, page, type[highlight|note|bookmark],
            color, rects_json, text, created_at)
reading_sessions(id, book_id, started_at, duration, pages_read)
collections(id, name) / book_collections(book_id, collection_id)
tags(id, name) / book_tags(book_id, tag_id)
page_text(book_id, page, content)   -- FTS5 virtual table
settings(key, value)
```

---

## 5. Security Design

Because the app handles personal files and runs on a PDF parser (a classic attack surface), security is built in from day one:

### Data Protection
- Encryption at rest: every book file is encrypted with XChaCha20-Poly1305 or AES-256-GCM, and the database with SQLCipher
- Key management: master key derived from your passphrase with Argon2id, then stored or wrapped using the OS keychain (Windows Credential Manager, macOS Keychain, libsecret)
- App lock with auto-lock on idle, and optional biometrics later
- Encrypted backups and export, with integrity checks via SHA-256

### App Hardening
- Tauri capability allowlist: only the commands you explicitly expose
- Strict Content Security Policy: no remote scripts, no `eval`, no inline scripts
- No network access by default; a fully offline reader has almost no attack surface
- Disable JavaScript and external actions embedded in PDFs
- Parse and render PDFs in Web Workers, never on the UI thread
- Validate file type, size, and structure on import, and reject malformed files
- Sanitize all filenames and metadata, using path-traversal-safe vault paths (IDs, never user-supplied names)

### Supply Chain and Updates
- Lock dependencies, run `cargo audit` and `npm audit` in CI, and keep dependencies minimal
- Signed releases and signed auto-updates (Tauri updater)
- Don't log sensitive data, and keep temp files in memory or securely wiped

---

## 6. Project Structure

```text
readingLife/
├─ src/                    # React frontend
│  ├─ features/
│  │  ├─ library/
│  │  ├─ reader/           # page-flip, themes, toolbar
│  │  ├─ scanner/
│  │  ├─ annotations/
│  │  └─ search/
│  ├─ components/ui/       # design system
│  ├─ workers/             # pdf.worker, ocr.worker
│  ├─ store/
│  └─ lib/ipc.ts           # typed Tauri command wrappers
├─ src-tauri/
│  ├─ src/
│  │  ├─ commands/         # import, read_file, backup...
│  │  ├─ crypto/           # argon2, aead, keystore
│  │  ├─ db/               # sqlcipher, migrations
│  │  ├─ vault/            # encrypted file store
│  │  └─ jobs/             # background queue
│  └─ capabilities/        # permission allowlists
├─ scanner-sidecar/        # Python/OpenCV pipeline
└─ docs/
```

---

## 7. UI/UX Direction

- Design language: calm, editorial, lots of whitespace, with a serif for reading and a clean sans (Inter) for UI
- Glass and depth: soft blur panels, layered shadows, subtle grain
- Motion: 60fps transitions, with spring physics for page turns, shelf hover, and panels
- Distraction-free reader: chrome fades out while reading and returns on mouse move
- Details that feel premium: cover-color-adaptive accent theme, tactile micro-interactions, skeleton loaders instead of spinners, instant app start
- Full dark and light support, plus accessibility (font scaling, contrast, dyslexia-friendly font)

---

## 8. Build Roadmap

| Phase | Deliverable |
|---|---|
| 1. Foundation | Tauri + React shell, design system, encrypted vault, SQLite, PDF import |
| 2. Core reader | PDF.js rendering, progress saving, themes, search, bookmarks |
| 3. Realistic feel | Page-flip, two-page spread, textures, sounds, shelf UI |
| 4. Annotations | Highlights, notes, export |
| 5. Scanner | Photo import, dewarp, OCR, auto-PDF |
| 6. Polish and security pass | Pen-test mindset review, performance, signed builds |
| 7. Expansion | EPUB support, phone sync, local AI features |

---

## 10. Threat Model

| Threat | Example | Mitigation |
|---|---|---|
| Malicious PDF | Crafted file exploits the parser | Render in a Worker, disable PDF JS, validate on import, strict CSP |
| Stolen laptop or disk | Someone copies your vault | Encrypted files and DB, Argon2id key, auto-lock |
| Malware reading app data | Another process reads the library | OS keychain wrapping, no plaintext temp files |
| Compromised dependency | Bad npm or crate update | Lockfiles, `cargo audit`/`npm audit`, minimal deps, pinned versions |
| XSS in the webview | Injected metadata runs as code | Sanitize all metadata, no `eval`, no remote content |
| Tampered update | Fake installer | Signed releases and signed updater manifest |

Out of scope for now: a nation-state attacker, or malware running as you while the app is unlocked.

---

## 11. Encryption Design in Detail

**Key hierarchy**
```text
Passphrase ──Argon2id(salt, m=64MB, t=3, p=1)──► KEK (key-encryption key)
KEK unwraps ──► Master Key (random 256-bit, stored wrapped on disk)
Master Key ──HKDF──► DB key | File key | Backup key
```
Changing your passphrase only re-wraps the master key. Nothing else needs re-encrypting.

**Encrypted file format (vault)**
- Files are split into **chunks of 64 KB**, each sealed with XChaCha20-Poly1305
- Each chunk has its own nonce, and the chunk index is bound in as associated data, so chunks can't be reordered or swapped
- Chunking allows **random access**: opening page 300 of a 900-page PDF decrypts only the needed bytes, not the whole file
- Vault filenames are random UUIDs, never the real title

**Rules**
- Keys live only in Rust memory (use `zeroize` to wipe on lock)
- Decrypted bytes are streamed to the frontend through a custom Tauri protocol, never written to disk
- Auto-lock after idle time wipes keys and blurs the UI

---

## 12. Rust Command Contract

```rust
// Auth
unlock(passphrase) -> Result<()>
lock() -> ()
change_passphrase(old, new) -> Result<()>

// Library
import_file(path) -> Result<BookId>          // validates, encrypts, extracts cover
list_books(filter, sort, page) -> Vec<BookSummary>
get_book(id) -> BookDetail
delete_book(id) -> Result<()>

// Reading
read_range(file_id, offset, len) -> Bytes    // streamed, decrypted on demand
save_progress(book_id, page, zoom) -> ()

// Annotations & search
add_annotation(book_id, annotation) -> Id
search(query, scope) -> Vec<Hit>

// Scanner
start_scan_job(images[]) -> JobId
job_status(job_id) -> JobState

// Backup
export_backup(dest) -> Result<()>            // encrypted archive
restore_backup(src, passphrase) -> Result<()>
```

Each command validates its inputs, returns typed errors, and is listed in the capability allowlist. Nothing else is exposed.

---

## 13. Reader Engine Design

**Rendering pipeline**
1. Request page N → check the in-memory page cache
2. On a miss, the PDF.js worker renders to an `OffscreenCanvas`
3. Pre-render N±2 pages in idle time
4. Page-flip layer converts canvases to textures
5. The text layer is rendered separately for selection, search highlight, and annotations

**Performance rules**
- Keep at most about 7 rendered pages in memory
- Render at device pixel ratio, with a low-res preview first, then sharpen
- Run the page-turn animation on the GPU (WebGL), never by re-rendering the PDF during the animation

**Realistic page turn, in two stages**
- **Stage 1:** StPageFlip for a fast, good-looking curl
- **Stage 2:** a custom Three.js mesh. A subdivided plane is bent with a vertex shader (cylinder-fold math), with a paper texture, a back-face showing the next page ghosted through, dynamic shadow, and a stack-thickness edge on the sides

**Annotations**
Highlights are stored as normalized rectangles (0–1 coordinates), so they stay correct at any zoom or screen size.

---

## 14. Scanner Pipeline in Detail

```text
Photo → resize for processing
      → edge detection (Canny) → largest quadrilateral contour
      → perspective warp (homography)
      → dewarp curved pages (text-line fitting / page-surface model)
      → shadow removal (background estimate + divide)
      → adaptive threshold or color-preserving enhance
      → deskew
      → OCR (Tesseract first, PaddleOCR for better accuracy)
      → build PDF with invisible text layer
```

- **Two modes:** "Document" (clean B&W) and "Color book" (keeps illustrations)
- **Manual corner adjustment** as a fallback when auto-detection fails
- **Batch mode:** drop 200 photos, process in a background queue, review thumbnails, and fix bad pages
- Page order, rotation, and deletion editor before the final PDF is built
- Runs fully offline in a sidecar process with no network access

---

## 15. Design System

**Tokens**
- **Type:** Inter for UI; a reading serif such as Literata or Source Serif (user-selectable)
- **Radius:** 12px cards, 20px large panels
- **Motion:** spring (stiffness ~260, damping ~26) for panels, 200–300ms ease-out for fades
- **Themes:** Paper `#F6F1E7`, Sepia `#EADFC8`, Night `#17181C`, OLED `#000`
- **Accent:** auto-extracted from the current book cover

**Key screens**
1. **Unlock screen:** minimal, passphrase field, soft background
2. **Home / Library:** "Continue reading" hero, shelf rows with 3D-tilt covers
3. **Book detail:** large cover, progress ring, notes count, reading time
4. **Reader:** full-bleed page, auto-hiding toolbar, side panel (contents, search, notes)
5. **Scanner studio:** capture list, live preview of cleanup, before/after slider
6. **Notes hub:** all highlights across books, searchable, exportable
7. **Settings:** theme, security, backup, shortcuts

**Premium details**
- Smooth shared-element transition from shelf cover to opened book
- Command palette (`Ctrl/Cmd+K`) for everything
- Reading progress shown as a subtle page-edge thickness
- Empty states with real design, not blank screens

---

## 16. Testing, CI, and Release

- **Unit:** Rust (crypto round-trips, tamper detection), TS (stores, utils)
- **Security tests:** corrupt a chunk and confirm decryption fails; fuzz the import validator with malformed PDFs
- **E2E:** Playwright against the Tauri build
- **CI (GitHub Actions):** lint, test, `cargo audit`, `npm audit`, build per OS
- **Release:** signed installers, versioned migrations for the DB, and a backup before every migration

---

## 17. Scaffold (First Commands)

```bash
npm create tauri-app@latest reader -- --template react-ts
cd reader
npm i zustand @tanstack/react-query framer-motion gsap pdfjs-dist page-flip
npm i -D tailwindcss postcss autoprefixer
# Rust side (src-tauri/Cargo.toml)
# argon2, chacha20poly1305, hkdf, zeroize, rusqlite (sqlcipher), keyring, sha2, uuid, serde
```

**First two weeks**
1. Week 1: shell, design tokens, unlock screen, vault encryption, SQLite, import PDF
2. Week 2: library grid, PDF.js reader in a Worker, progress saving, themes

---

## 18. Risks and Decisions to Make

- **PDF.js vs PDFium:** start with PDF.js, switch only if performance demands it
- **Realism vs performance:** build the simple curl first, then upgrade to the shader
- **Scanner language:** Python sidecar is faster to build; Rust is cleaner to ship. Start with Python.
- **Cloud sync:** keep out of scope until the local app is solid
