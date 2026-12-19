mod commands;
mod models;
mod services;
mod utils;

use commands::backup::{export_notes_archive, import_notes_archive};
use commands::folder::validate_folder;
use commands::font::{get_system_fonts, set_font_family, set_use_custom_font};
use commands::i18n::get_translations;
use commands::images::{
    add_image_from_bytes, add_image_from_path, add_image_from_url, get_images_dir,
    purge_unused_images,
};
use commands::notes::{
    apply_default_thread_name, check_day_boundary, check_todays_note_exists, create_note,
    delete_note, detect_threads, ensure_thread, get_last_available_note_path,
    get_note_path_by_offset, get_statistics, list_note_dates, list_notes, list_notes_by_date,
    open_todays_note, purge_empty_notes, read_last_available_note, read_note_by_offset,
    read_note_content, remove_thread, save_note_content, toggle_thread_pin,
};
use commands::search::{
    aggregate_thread, get_pinned_threads, get_thread_content, process_search_results, search_notes,
    search_notes_by_tag, search_tags, search_threads,
};
use commands::settings::{
    reset_config_to_defaults, set_control_center_width, set_locale, set_notes_folder,
    set_notes_list_layout, set_remember_app_layout, set_remember_settings, set_search_is_fuzzy,
    set_search_mode, set_search_selected_tag, set_sidebar_open, switch_notes_folder, update_config,
};
use commands::setup::initialize_app;
use commands::tags::{add_note_tag, get_all_tags, get_tag_suggestions, remove_note_tag};
use commands::theme::{get_theme_colors, set_theme};
use models::app_state::AppState;
use models::config::AppConfig;
use models::note_session::NoteSession;
use services::folder_index::FolderIndex;
use services::note_manager::NoteManager;
use services::tag_manager::TagManager;
use std::sync::Mutex;
use utils::window::show_window;

/// The main entry point of the application's core logic.
///
/// This function:
/// 1. Loads the application's persistent configuration.
/// 2. Initializes the Tauri builder with necessary plugins.
/// 3. Registers application-wide state managers (AppState).
/// 4. Registers all the `invoke_handler` commands used by the frontend.
/// 5. Configures the initial window state.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Load the config once; the setup closure reuses this instance.
    let config = AppConfig::load();
    let setup_config = config.clone();
    let note_manager = NoteManager::new(config.notes_folder.clone(), config.locale.clone());

    let mut builder = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init());

    if config.remember_app_layout {
        builder = builder.plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(
                    tauri_plugin_window_state::StateFlags::all()
                        & !tauri_plugin_window_state::StateFlags::VISIBLE,
                )
                .build(),
        );
    }

    let app = builder
        .manage(AppState {
            folder_index: Mutex::new(FolderIndex::empty(note_manager.notes_folder.clone())),
            note_manager: Mutex::new(note_manager),
            tag_manager: Mutex::new(TagManager::new()),
            note_session: Mutex::new(NoteSession::new()),
            config: Mutex::new(config),
        })
        .invoke_handler(tauri::generate_handler![
            add_note_tag,
            remove_note_tag,
            apply_default_thread_name,
            check_day_boundary,
            check_todays_note_exists,
            create_note,
            delete_note,
            detect_threads,
            export_notes_archive,
            import_notes_archive,
            get_last_available_note_path,
            get_note_path_by_offset,
            get_pinned_threads,
            get_thread_content,
            read_last_available_note,
            read_note_by_offset,
            read_note_content,
            save_note_content,
            ensure_thread,
            remove_thread,
            toggle_thread_pin,
            open_todays_note,
            initialize_app,
            show_window,
            search_notes,
            search_threads,
            search_tags,
            search_notes_by_tag,
            aggregate_thread,
            process_search_results,
            get_translations,
            add_image_from_path,
            add_image_from_url,
            add_image_from_bytes,
            get_images_dir,
            purge_unused_images,
            get_theme_colors,
            get_system_fonts,
            get_all_tags,
            get_tag_suggestions,
            get_statistics,
            list_note_dates,
            list_notes,
            list_notes_by_date,
            purge_empty_notes,
            reset_config_to_defaults,
            set_control_center_width,
            set_locale,
            set_notes_folder,
            set_notes_list_layout,
            set_remember_app_layout,
            set_remember_settings,
            set_search_mode,
            set_search_is_fuzzy,
            set_search_selected_tag,
            set_sidebar_open,
            set_theme,
            set_font_family,
            set_use_custom_font,
            switch_notes_folder,
            update_config,
            validate_folder
        ])
        .setup(move |app| {
            models::app_state::init_config_saver(app.handle());

            let config = setup_config;
            if !config.remember_app_layout {
                let _ = utils::window::setup_main_window(app.handle());
            }

            let images_dir = config.notes_folder.join("images");
            let _ = std::fs::create_dir_all(&images_dir);
            // Per-file asset scope: allow only the images actually referenced by notes
            let _ = commands::images::allow_referenced_images(app.handle(), &config.notes_folder);

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|_app_handle, event| {
        if let tauri::RunEvent::Exit = event {
            // Persist any settings changes that were still pending debounce.
            models::app_state::flush_pending_config_save();
        }
    });
}
