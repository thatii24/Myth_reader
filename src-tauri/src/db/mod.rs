use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BookRecord {
    pub id: String,
    pub title: String,
    pub author: String,
    pub cover_path: Option<String>,
    pub file_id: String,
    pub book_type: String,
    pub pages: i64,
    pub added_at: String,
    pub last_opened_at: Option<String>,
    pub progress: f64,
    pub current_page: i64,
    pub checksum: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AnnotationRecord {
    pub id: String,
    pub book_id: String,
    pub page: i64,
    pub kind: String,
    pub color: String,
    pub rects_json: String,
    pub text: String,
    pub created_at: String,
}

pub struct Database {
    conn: Connection,
    path: PathBuf,
}

impl Database {
    pub fn open(app_data_dir: &Path) -> Result<Self, String> {
        std::fs::create_dir_all(app_data_dir)
            .map_err(|e| format!("Failed to create app data dir: {e}"))?;
        let path = app_data_dir.join("readinglife.sqlite");
        let conn = Connection::open(&path)
            .map_err(|e| format!("Failed to open SQLite database: {e}"))?;
        let db = Self { conn, path };
        db.init_schema()?;
        Ok(db)
    }

    #[cfg(test)]
    pub fn open_in_memory() -> Result<Self, String> {
        let conn = Connection::open_in_memory().map_err(|e| e.to_string())?;
        let db = Self {
            conn,
            path: PathBuf::from(":memory:"),
        };
        db.init_schema()?;
        Ok(db)
    }

    pub fn path(&self) -> &Path {
        &self.path
    }

    fn init_schema(&self) -> Result<(), String> {
        self.conn
            .execute_batch(
                "
                PRAGMA journal_mode = WAL;
                PRAGMA foreign_keys = ON;

                CREATE TABLE IF NOT EXISTS vault_meta (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS files (
                    id TEXT PRIMARY KEY,
                    vault_path TEXT NOT NULL,
                    size INTEGER NOT NULL,
                    mime TEXT NOT NULL,
                    sha256 TEXT NOT NULL,
                    encrypted_nonce TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS books (
                    id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    author TEXT NOT NULL,
                    cover_path TEXT,
                    file_id TEXT NOT NULL,
                    book_type TEXT NOT NULL DEFAULT 'pdf',
                    pages INTEGER NOT NULL DEFAULT 1,
                    added_at TEXT NOT NULL,
                    last_opened_at TEXT,
                    progress REAL NOT NULL DEFAULT 0.0,
                    current_page INTEGER NOT NULL DEFAULT 1,
                    checksum TEXT NOT NULL,
                    FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS annotations (
                    id TEXT PRIMARY KEY,
                    book_id TEXT NOT NULL,
                    page INTEGER NOT NULL,
                    kind TEXT NOT NULL,
                    color TEXT NOT NULL,
                    rects_json TEXT NOT NULL,
                    text TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS reading_sessions (
                    id TEXT PRIMARY KEY,
                    book_id TEXT NOT NULL,
                    started_at TEXT NOT NULL,
                    duration INTEGER NOT NULL,
                    pages_read INTEGER NOT NULL,
                    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );
                ",
            )
            .map_err(|e| format!("Failed to initialize DB schema: {e}"))?;
        Ok(())
    }

    pub fn get_meta(&self, key: &str) -> Result<Option<String>, String> {
        self.conn
            .query_row(
                "SELECT value FROM vault_meta WHERE key = ?1",
                params![key],
                |row| row.get(0),
            )
            .optional()
            .map_err(|e| e.to_string())
    }

    pub fn set_meta(&self, key: &str, value: &str) -> Result<(), String> {
        self.conn
            .execute(
                "INSERT INTO vault_meta (key, value) VALUES (?1, ?2)
                 ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                params![key, value],
            )
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn insert_file(
        &self,
        id: &str,
        vault_path: &str,
        size: u64,
        mime: &str,
        sha256: &str,
        nonce: &str,
    ) -> Result<(), String> {
        self.conn
            .execute(
                "INSERT INTO files (id, vault_path, size, mime, sha256, encrypted_nonce)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                params![id, vault_path, size as i64, mime, sha256, nonce],
            )
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn insert_book(&self, book: &BookRecord) -> Result<(), String> {
        self.conn
            .execute(
                "INSERT INTO books (id, title, author, cover_path, file_id, book_type, pages, added_at, last_opened_at, progress, current_page, checksum)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
                params![
                    book.id,
                    book.title,
                    book.author,
                    book.cover_path,
                    book.file_id,
                    book.book_type,
                    book.pages,
                    book.added_at,
                    book.last_opened_at,
                    book.progress,
                    book.current_page,
                    book.checksum,
                ],
            )
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn list_books(&self) -> Result<Vec<BookRecord>, String> {
        let mut stmt = self
            .conn
            .prepare(
                "SELECT id, title, author, cover_path, file_id, book_type, pages, added_at, last_opened_at, progress, current_page, checksum
                 FROM books ORDER BY added_at DESC",
            )
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map([], |r| {
                Ok(BookRecord {
                    id: r.get(0)?,
                    title: r.get(1)?,
                    author: r.get(2)?,
                    cover_path: r.get(3)?,
                    file_id: r.get(4)?,
                    book_type: r.get(5)?,
                    pages: r.get(6)?,
                    added_at: r.get(7)?,
                    last_opened_at: r.get(8)?,
                    progress: r.get(9)?,
                    current_page: r.get(10)?,
                    checksum: r.get(11)?,
                })
            })
            .map_err(|e| e.to_string())?;

        let mut books = Vec::new();
        for b in rows {
            books.push(b.map_err(|e| e.to_string())?);
        }
        Ok(books)
    }

    pub fn get_book(&self, book_id: &str) -> Result<Option<BookRecord>, String> {
        self.conn
            .query_row(
                "SELECT id, title, author, cover_path, file_id, book_type, pages, added_at, last_opened_at, progress, current_page, checksum
                 FROM books WHERE id = ?1",
                params![book_id],
                |r| {
                    Ok(BookRecord {
                        id: r.get(0)?,
                        title: r.get(1)?,
                        author: r.get(2)?,
                        cover_path: r.get(3)?,
                        file_id: r.get(4)?,
                        book_type: r.get(5)?,
                        pages: r.get(6)?,
                        added_at: r.get(7)?,
                        last_opened_at: r.get(8)?,
                        progress: r.get(9)?,
                        current_page: r.get(10)?,
                        checksum: r.get(11)?,
                    })
                },
            )
            .optional()
            .map_err(|e| e.to_string())
    }

    pub fn delete_book(&self, book_id: &str) -> Result<Option<String>, String> {
        let file_id: Option<String> = self
            .conn
            .query_row(
                "SELECT file_id FROM books WHERE id = ?1",
                params![book_id],
                |r| r.get(0),
            )
            .optional()
            .map_err(|e| e.to_string())?;

        self.conn
            .execute("DELETE FROM books WHERE id = ?1", params![book_id])
            .map_err(|e| e.to_string())?;

        if let Some(ref fid) = file_id {
            self.conn
                .execute("DELETE FROM files WHERE id = ?1", params![fid])
                .map_err(|e| e.to_string())?;
        }
        Ok(file_id)
    }

    pub fn save_progress(&self, book_id: &str, page: i64, progress: f64) -> Result<(), String> {
        let now = chrono::Utc::now().to_rfc3339();
        self.conn
            .execute(
                "UPDATE books SET current_page = ?1, progress = ?2, last_opened_at = ?3 WHERE id = ?4",
                params![page, progress, now, book_id],
            )
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn add_annotation(
        &self,
        book_id: &str,
        page: i64,
        kind: &str,
        color: &str,
        rects_json: &str,
        text: &str,
    ) -> Result<AnnotationRecord, String> {
        let rec = AnnotationRecord {
            id: Uuid::new_v4().to_string(),
            book_id: book_id.to_string(),
            page,
            kind: kind.to_string(),
            color: color.to_string(),
            rects_json: rects_json.to_string(),
            text: text.to_string(),
            created_at: chrono::Utc::now().to_rfc3339(),
        };
        self.conn
            .execute(
                "INSERT INTO annotations (id, book_id, page, kind, color, rects_json, text, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
                params![
                    rec.id,
                    rec.book_id,
                    rec.page,
                    rec.kind,
                    rec.color,
                    rec.rects_json,
                    rec.text,
                    rec.created_at,
                ],
            )
            .map_err(|e| e.to_string())?;
        Ok(rec)
    }

    pub fn delete_annotation(&self, annotation_id: &str) -> Result<(), String> {
        self.conn
            .execute("DELETE FROM annotations WHERE id = ?1", params![annotation_id])
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn search_notes(&self, query: &str) -> Result<Vec<AnnotationRecord>, String> {
        let pattern = format!("%{}%", query);
        let mut stmt = self
            .conn
            .prepare(
                "SELECT id, book_id, page, kind, color, rects_json, text, created_at
                 FROM annotations WHERE text LIKE ?1 ORDER BY created_at DESC LIMIT 200",
            )
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map(params![pattern], |r| {
                Ok(AnnotationRecord {
                    id: r.get(0)?,
                    book_id: r.get(1)?,
                    page: r.get(2)?,
                    kind: r.get(3)?,
                    color: r.get(4)?,
                    rects_json: r.get(5)?,
                    text: r.get(6)?,
                    created_at: r.get(7)?,
                })
            })
            .map_err(|e| e.to_string())?;

        let mut out = Vec::new();
        for row in rows {
            out.push(row.map_err(|e| e.to_string())?);
        }
        Ok(out)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_db_books_and_annotations_roundtrip() {
        let db = Database::open_in_memory().unwrap();
        db.insert_file("f1", "/vault/f1.rlv", 1024, "application/pdf", "abc123", "0011")
            .unwrap();
        let book = BookRecord {
            id: "b1".to_string(),
            title: "The Sounding Sea".to_string(),
            author: "A. Navigator".to_string(),
            cover_path: None,
            file_id: "f1".to_string(),
            book_type: "pdf".to_string(),
            pages: 240,
            added_at: chrono::Utc::now().to_rfc3339(),
            last_opened_at: None,
            progress: 0.0,
            current_page: 1,
            checksum: "abc123".to_string(),
        };
        db.insert_book(&book).unwrap();
        assert_eq!(db.list_books().unwrap().len(), 1);

        db.save_progress("b1", 42, 0.175).unwrap();
        let fetched = db.get_book("b1").unwrap().unwrap();
        assert_eq!(fetched.current_page, 42);

        let note = db
            .add_annotation("b1", 42, "highlight", "gold", "[]", "Charting the deep shoals")
            .unwrap();
        let hits = db.search_notes("shoals").unwrap();
        assert_eq!(hits.len(), 1);
        assert_eq!(hits[0].id, note.id);

        db.delete_annotation(&note.id).unwrap();
        assert!(db.search_notes("shoals").unwrap().is_empty());

        let fid = db.delete_book("b1").unwrap();
        assert_eq!(fid.as_deref(), Some("f1"));
        assert!(db.list_books().unwrap().is_empty());
    }
}
