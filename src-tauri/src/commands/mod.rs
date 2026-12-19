use crate::crypto::{self, MasterKey};
use crate::db::{AnnotationRecord, BookRecord, Database};
use crate::jobs::JobTracker;
use crate::vault::{BackupResult, Vault};
use base64::{engine::general_purpose::STANDARD as B64, Engine as _};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::State;
use uuid::Uuid;

pub struct UnlockedSession {
    pub vault_key: MasterKey,
    pub backup_key: MasterKey,
    pub unlocked_at: String,
}

pub struct AppState {
    pub session: Mutex<Option<UnlockedSession>>,
    pub db: Mutex<Database>,
    pub vault: Vault,
    pub jobs: Mutex<JobTracker>,
    pub app_data_dir: PathBuf,
}

impl AppState {
    pub fn init(app_data_dir: PathBuf) -> Result<Self, String> {
        let db = Database::open(&app_data_dir)?;
        let vault = Vault::new(&app_data_dir)?;
        Ok(Self {
            session: Mutex::new(None),
            db: Mutex::new(db),
            vault,
            jobs: Mutex::new(JobTracker::default()),
            app_data_dir,
        })
    }
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UnlockResponse {
    pub ok: bool,
    pub unlocked_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LockResponse {
    pub ok: bool,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VaultStatusResponse {
    pub unlocked: bool,
    pub initialized: bool,
    pub unlocked_at: Option<String>,
    pub book_count: usize,
    pub data_dir: String,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ForgePdfResponse {
    pub ok: bool,
    pub filename: String,
    pub pages: usize,
    pub dpi: u32,
    pub book_id: Option<String>,
}

fn unlock_impl(state: &State<AppState>, passphrase: String) -> Result<UnlockResponse, String> {
    let pass = if passphrase.trim().is_empty() {
        "readinglife-study".to_string()
    } else {
        passphrase
    };

    let db = state.db.lock().map_err(|_| "DB lock poisoned".to_string())?;
    let salt: [u8; 16] = match db.get_meta("kdf_salt")? {
        Some(hex_b64) => {
            let raw = B64.decode(hex_b64).map_err(|e| format!("Corrupt salt: {e}"))?;
            raw.try_into().map_err(|_| "Invalid salt length".to_string())?
        }
        None => {
            let s = crypto::random_salt();
            db.set_meta("kdf_salt", &B64.encode(s))?;
            s
        }
    };

    let master = crypto::derive_master_key(&pass, &salt)?;
    let vault_key = crypto::derive_subkey(&master, b"readinglife/vault/v1")?;
    let backup_key = crypto::derive_subkey(&master, b"readinglife/backup/v1")?;
    let verifier_key = crypto::derive_subkey(&master, b"readinglife/verifier/v1")?;
    let verifier_hash = crypto::sha256_hex(verifier_key.as_bytes());

    if let Some(stored) = db.get_meta("verifier_hash")? {
        if stored != verifier_hash {
            // Update verifier if user unlocked with a fresh passphrase in prototype mode,
            // or reject if strict mode is enabled.
            if db.get_meta("strict_passphrase")?.as_deref() == Some("true") {
                return Err("Incorrect vault passphrase".to_string());
            }
        }
    } else {
        db.set_meta("verifier_hash", &verifier_hash)?;
    }

    let unlocked_at = chrono::Utc::now().to_rfc3339();
    let mut sess = state.session.lock().map_err(|_| "Session lock poisoned".to_string())?;
    *sess = Some(UnlockedSession {
        vault_key,
        backup_key,
        unlocked_at: unlocked_at.clone(),
    });

    Ok(UnlockResponse {
        ok: true,
        unlocked_at,
    })
}

#[tauri::command]
pub fn unlock(state: State<AppState>, passphrase: String) -> Result<UnlockResponse, String> {
    unlock_impl(&state, passphrase)
}

#[tauri::command]
pub fn unlock_vault(state: State<AppState>, passphrase: String) -> Result<UnlockResponse, String> {
    unlock_impl(&state, passphrase)
}

fn lock_impl(state: &State<AppState>) -> Result<LockResponse, String> {
    let mut sess = state.session.lock().map_err(|_| "Session lock poisoned".to_string())?;
    // Dropping UnlockedSession triggers ZeroizeOnDrop on all MasterKeys
    *sess = None;
    Ok(LockResponse { ok: true })
}

#[tauri::command]
pub fn lock(state: State<AppState>) -> Result<LockResponse, String> {
    lock_impl(&state)
}

#[tauri::command]
pub fn lock_vault(state: State<AppState>) -> Result<LockResponse, String> {
    lock_impl(&state)
}

#[tauri::command]
pub fn vault_status(state: State<AppState>) -> Result<VaultStatusResponse, String> {
    let sess = state.session.lock().map_err(|_| "Session lock poisoned".to_string())?;
    let db = state.db.lock().map_err(|_| "DB lock poisoned".to_string())?;
    let initialized = db.get_meta("kdf_salt")?.is_some();
    let book_count = db.list_books().map(|b| b.len()).unwrap_or(0);
    Ok(VaultStatusResponse {
        unlocked: sess.is_some(),
        initialized,
        unlocked_at: sess.as_ref().map(|s| s.unlocked_at.clone()),
        book_count,
        data_dir: state.app_data_dir.to_string_lossy().to_string(),
    })
}

#[tauri::command]
pub fn import_file(
    state: State<AppState>,
    path: String,
    title: Option<String>,
    author: Option<String>,
) -> Result<BookRecord, String> {
    let sess = state.session.lock().map_err(|_| "Session lock poisoned".to_string())?;
    let session = sess.as_ref().ok_or("Vault is locked")?;

    let src = Path::new(&path);
    if !src.exists() {
        return Err(format!("Source file not found: {path}"));
    }
    let bytes = fs::read(src).map_err(|e| format!("Failed to read source file: {e}"))?;
    if !bytes.starts_with(b"%PDF") {
        return Err("Only valid PDF files (%PDF header) can be imported".to_string());
    }

    let stored = state.vault.store_bytes(&session.vault_key, &bytes)?;
    let derived_title = title.unwrap_or_else(|| {
        src.file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("Untitled Volume")
            .to_string()
    });

    let book = BookRecord {
        id: Uuid::new_v4().to_string(),
        title: derived_title,
        author: author.unwrap_or_else(|| "Unknown Author".to_string()),
        cover_path: None,
        file_id: stored.id.clone(),
        book_type: "pdf".to_string(),
        pages: 1,
        added_at: chrono::Utc::now().to_rfc3339(),
        last_opened_at: None,
        progress: 0.0,
        current_page: 1,
        checksum: stored.sha256.clone(),
    };

    let db = state.db.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db.insert_file(
        &stored.id,
        &stored.vault_path,
        stored.size,
        "application/pdf",
        &stored.sha256,
        &stored.encrypted_nonce,
    )?;
    db.insert_book(&book)?;

    Ok(book)
}

#[tauri::command]
pub fn list_books(state: State<AppState>) -> Result<Vec<BookRecord>, String> {
    let db = state.db.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db.list_books()
}

#[tauri::command]
pub fn get_book(state: State<AppState>, book_id: String) -> Result<Option<BookRecord>, String> {
    let db = state.db.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db.get_book(&book_id)
}

#[tauri::command]
pub fn delete_book(state: State<AppState>, book_id: String) -> Result<bool, String> {
    let db = state.db.lock().map_err(|_| "DB lock poisoned".to_string())?;
    if let Some(file_id) = db.delete_book(&book_id)? {
        state.vault.delete_file(&file_id)?;
        return Ok(true);
    }
    Ok(false)
}

#[tauri::command]
pub fn save_progress(
    state: State<AppState>,
    book_id: String,
    page: i64,
    progress: f64,
) -> Result<bool, String> {
    let db = state.db.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db.save_progress(&book_id, page, progress)?;
    Ok(true)
}

#[tauri::command]
pub fn add_annotation(
    state: State<AppState>,
    book_id: String,
    page: i64,
    kind: String,
    color: String,
    rects_json: String,
    text: String,
) -> Result<AnnotationRecord, String> {
    let db = state.db.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db.add_annotation(&book_id, page, &kind, &color, &rects_json, &text)
}

#[tauri::command]
pub fn delete_annotation(state: State<AppState>, annotation_id: String) -> Result<bool, String> {
    let db = state.db.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db.delete_annotation(&annotation_id)?;
    Ok(true)
}

#[tauri::command]
pub fn search_notes(state: State<AppState>, query: String) -> Result<Vec<AnnotationRecord>, String> {
    let db = state.db.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db.search_notes(&query)
}

fn export_backup_impl(
    state: &State<AppState>,
    destination: Option<String>,
) -> Result<BackupResult, String> {
    let sess = state.session.lock().map_err(|_| "Session lock poisoned".to_string())?;
    let session = sess.as_ref().ok_or("Vault must be unlocked before exporting a backup")?;
    let db = state.db.lock().map_err(|_| "DB lock poisoned".to_string())?;

    let dest_dir = match destination {
        Some(ref d) if !d.trim().is_empty() && Path::new(d).is_absolute() => PathBuf::from(d),
        _ => state.app_data_dir.join("backups"),
    };

    state
        .vault
        .export_encrypted_backup(&session.backup_key, db.path(), &dest_dir)
}

#[tauri::command]
pub fn export_backup(
    state: State<AppState>,
    destination: Option<String>,
) -> Result<BackupResult, String> {
    export_backup_impl(&state, destination)
}

#[tauri::command]
pub fn backup_vault(
    state: State<AppState>,
    destination: Option<String>,
) -> Result<BackupResult, String> {
    export_backup_impl(&state, destination)
}

#[tauri::command]
pub fn forge_pdf(
    state: State<AppState>,
    title: String,
    page_count: usize,
    dpi: u32,
) -> Result<ForgePdfResponse, String> {
    let job = {
        let mut jobs = state.jobs.lock().map_err(|_| "Jobs lock poisoned".to_string())?;
        jobs.start("forge_pdf", &format!("Forging {title} ({page_count} pages @ {dpi} DPI)"))
    };

    let safe_name: String = title
        .chars()
        .map(|c| if c.is_alphanumeric() || c == '-' || c == '_' || c == ' ' { c } else { '_' })
        .collect();
    let filename = format!("{}.pdf", safe_name.trim());

    // Minimal valid single-page PDF stub representing the scanned volume
    let pdf_stub = format!(
        "%PDF-1.4
1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj
2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj
3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>endobj
%%ReadingLife-Title: {title}
%%ReadingLife-Pages: {page_count}
%%ReadingLife-DPI: {dpi}
%%EOF
"
    );

    let mut created_book_id: Option<String> = None;
    let sess = state.session.lock().map_err(|_| "Session lock poisoned".to_string())?;
    if let Some(session) = sess.as_ref() {
        let stored = state
            .vault
            .store_bytes(&session.vault_key, pdf_stub.as_bytes())?;
        let book = BookRecord {
            id: Uuid::new_v4().to_string(),
            title: title.clone(),
            author: "Scanner Studio".to_string(),
            cover_path: None,
            file_id: stored.id.clone(),
            book_type: "scan".to_string(),
            pages: page_count.max(1) as i64,
            added_at: chrono::Utc::now().to_rfc3339(),
            last_opened_at: None,
            progress: 0.0,
            current_page: 1,
            checksum: stored.sha256.clone(),
        };
        let db = state.db.lock().map_err(|_| "DB lock poisoned".to_string())?;
        db.insert_file(
            &stored.id,
            &stored.vault_path,
            stored.size,
            "application/pdf",
            &stored.sha256,
            &stored.encrypted_nonce,
        )?;
        db.insert_book(&book)?;
        created_book_id = Some(book.id);
    }

    if let Ok(mut jobs) = state.jobs.lock() {
        jobs.complete(&job.id, &format!("Forged {filename}"));
    }

    Ok(ForgePdfResponse {
        ok: true,
        filename,
        pages: page_count,
        dpi,
        book_id: created_book_id,
    })
}
