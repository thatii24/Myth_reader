pub mod commands;
pub mod crypto;
pub mod db;
pub mod jobs;
pub mod vault;

use commands::AppState;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let data_dir = app
                .path()
                .app_data_dir()
                .map_err(|e| format!("Failed to resolve app data dir: {e}"))?;
            let state = AppState::init(data_dir)
                .map_err(|e| format!("Failed to initialize ReadingLife core: {e}"))?;
            app.manage(state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::unlock,
            commands::unlock_vault,
            commands::lock,
            commands::lock_vault,
            commands::vault_status,
            commands::import_file,
            commands::list_books,
            commands::get_book,
            commands::delete_book,
            commands::save_progress,
            commands::add_annotation,
            commands::delete_annotation,
            commands::search_notes,
            commands::export_backup,
            commands::backup_vault,
            commands::forge_pdf,
        ])
        .run(tauri::generate_context!())
        .expect("error while running ReadingLife");
}
