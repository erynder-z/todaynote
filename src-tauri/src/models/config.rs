//! Application configuration and persistent settings.

use crate::utils;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;

/// Configuration for a keyboard shortcut.
#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct ShortcutConfig {
    pub key: String,
    pub primary: bool,
    pub secondary: bool,
    pub description: String,
}

/// Persistent configuration for the todaynote application.
///
/// This struct is serialized to and deserialized from a `config.json` file
/// stored in the application's data directory.
#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct AppConfig {
    /// Root directory for note storage.
    pub notes_folder: PathBuf,
    /// Selected application language code.
    pub locale: String,
    /// Currently active UI theme.
    pub theme: String,
    /// Whether to restore window dimensions and layout across sessions.
    pub remember_app_layout: bool,
    /// Layout style for the notes list ("list" or "masonry").
    pub notes_list_layout: String,
    /// Whether to remember component settings (search mode, layout, etc.).
    pub remember_settings: bool,
    /// Last used search mode.
    pub search_mode: String,
    /// Last used fuzzy search setting.
    pub search_is_fuzzy: bool,
    /// Last selected tag in search.
    pub search_selected_tag: Option<String>,
    /// Whether the sidebar is currently open.
    pub sidebar_open: bool,
    /// Width of the sidebar in pixels.
    pub control_center_width: f64,
    /// Custom default name for the initial thread in a new daily note.
    pub default_thread_name: Option<String>,
    /// Whether to use the default thread name for new notes.
    pub use_default_thread_name: bool,
    /// Visual style for thread identification icons ("dotmatrix", "round", or "none").
    pub identicon_style: String,
    /// Last used thread shortcuts mode ("navigation" or "actions").
    pub thread_shortcuts_mode: String,
    /// Date format style ("medium" for standard format, "narrow" for abbreviated).
    pub date_format_style: String,
    /// Activity heatmap layout ("columns" for week columns, "months" for month calendar).
    #[serde(default = "default_heatmap_layout")]
    pub heatmap_layout: String,
    /// Text copy mode ("plain" for plain text, "markdown" for Markdown).
    pub text_copy_mode: String,
    /// Whether the floating toolbar is enabled.
    pub floating_toolbar_enabled: bool,
    /// Whether manual note creation is allowed.
    pub allow_manual_note_creation: bool,
    /// Global keyboard shortcuts configuration.
    pub shortcuts: HashMap<String, ShortcutConfig>,
    /// Custom font family to use for the application.
    pub font_family: Option<String>,
    /// Whether to use custom font or the default app font.
    pub use_custom_font: bool,
}

/// Default heatmap layout, used when loading configs saved before this
/// setting existed (serde default for `heatmap_layout`).
fn default_heatmap_layout() -> String {
    "columns".to_string()
}

impl Default for AppConfig {
    fn default() -> Self {
        let home_dir = utils::app_data::get_home_dir();
        let notes_folder = home_dir.join("notes");

        let mut shortcuts = HashMap::new();
        shortcuts.insert(
            "toggleSearch".to_string(),
            ShortcutConfig {
                key: "K".to_string(),
                primary: true,
                secondary: false,
                description: "Toggle search".to_string(),
            },
        );
        shortcuts.insert(
            "toggleNoteBrowser".to_string(),
            ShortcutConfig {
                key: "L".to_string(),
                primary: true,
                secondary: false,
                description: "Toggle note browser".to_string(),
            },
        );
        shortcuts.insert(
            "toggleSettings".to_string(),
            ShortcutConfig {
                key: ",".to_string(),
                primary: true,
                secondary: false,
                description: "Toggle settings".to_string(),
            },
        );
        shortcuts.insert(
            "toggleStatistics".to_string(),
            ShortcutConfig {
                key: "D".to_string(),
                primary: true,
                secondary: false,
                description: "Toggle statistics".to_string(),
            },
        );
        shortcuts.insert(
            "togglePinnedThreads".to_string(),
            ShortcutConfig {
                key: "P".to_string(),
                primary: true,
                secondary: false,
                description: "Toggle pinned threads".to_string(),
            },
        );
        shortcuts.insert(
            "toggleSidebar".to_string(),
            ShortcutConfig {
                key: "B".to_string(),
                primary: true,
                secondary: true,
                description: "Toggle sidebar".to_string(),
            },
        );
        shortcuts.insert(
            "toggleNoteBrowserLayout".to_string(),
            ShortcutConfig {
                key: "L".to_string(),
                primary: true,
                secondary: true,
                description: "Toggle note browser layout".to_string(),
            },
        );
        shortcuts.insert(
            "manageTags".to_string(),
            ShortcutConfig {
                key: "T".to_string(),
                primary: true,
                secondary: false,
                description: "Manage tags".to_string(),
            },
        );
        shortcuts.insert(
            "toggleNoteMetadata".to_string(),
            ShortcutConfig {
                key: "V".to_string(),
                primary: true,
                secondary: true,
                description: "Toggle note metadata".to_string(),
            },
        );
        shortcuts.insert(
            "deleteNote".to_string(),
            ShortcutConfig {
                key: "Backspace".to_string(),
                primary: true,
                secondary: true,
                description: "Delete note".to_string(),
            },
        );
        shortcuts.insert(
            "createNote".to_string(),
            ShortcutConfig {
                key: "N".to_string(),
                primary: true,
                secondary: false,
                description: "Create note".to_string(),
            },
        );
        shortcuts.insert(
            "closePopup".to_string(),
            ShortcutConfig {
                key: "Escape".to_string(),
                primary: false,
                secondary: false,
                description: "Close popup".to_string(),
            },
        );
        shortcuts.insert(
            "focusLastLine".to_string(),
            ShortcutConfig {
                key: "ArrowDown".to_string(),
                primary: true,
                secondary: true,
                description: "Focus last line".to_string(),
            },
        );
        shortcuts.insert(
            "jumpByNumber".to_string(),
            ShortcutConfig {
                key: "1,2,3,4,5,6,7,8,9,C,D,G,H,I,J,K,N,P,R,S".to_string(),
                primary: true,
                secondary: true,
                description: "Jump to thread".to_string(),
            },
        );
        shortcuts.insert(
            "toggleFuzzy".to_string(),
            ShortcutConfig {
                key: "F".to_string(),
                primary: true,
                secondary: true,
                description: "Toggle fuzzy search".to_string(),
            },
        );
        shortcuts.insert(
            "toggleSearchMode".to_string(),
            ShortcutConfig {
                key: "M".to_string(),
                primary: true,
                secondary: true,
                description: "Toggle search mode".to_string(),
            },
        );
        shortcuts.insert(
            "toggleFindInNote".to_string(),
            ShortcutConfig {
                key: "F".to_string(),
                primary: true,
                secondary: false,
                description: "Find in note".to_string(),
            },
        );
        shortcuts.insert(
            "navigateYesterday".to_string(),
            ShortcutConfig {
                key: "Y".to_string(),
                primary: true,
                secondary: true,
                description: "Go to yesterday's note".to_string(),
            },
        );
        shortcuts.insert(
            "navigateLastAvailable".to_string(),
            ShortcutConfig {
                key: "A".to_string(),
                primary: true,
                secondary: true,
                description: "Go to last available note".to_string(),
            },
        );
        shortcuts.insert(
            "navigateToday".to_string(),
            ShortcutConfig {
                key: "T".to_string(),
                primary: true,
                secondary: true,
                description: "Go to today's note".to_string(),
            },
        );
        shortcuts.insert(
            "toggleThreadOptionsMode".to_string(),
            ShortcutConfig {
                key: "O".to_string(),
                primary: true,
                secondary: true,
                description: "Toggle thread options mode".to_string(),
            },
        );
        shortcuts.insert(
            "threadOptionRemove".to_string(),
            ShortcutConfig {
                key: "R".to_string(),
                primary: true,
                secondary: true,
                description: "Delete note-thread".to_string(),
            },
        );
        shortcuts.insert(
            "threadOptionLinked".to_string(),
            ShortcutConfig {
                key: "L".to_string(),
                primary: true,
                secondary: true,
                description: "Show linked threads".to_string(),
            },
        );
        shortcuts.insert(
            "threadOptionCopy".to_string(),
            ShortcutConfig {
                key: "C".to_string(),
                primary: true,
                secondary: true,
                description: "Copy thread content".to_string(),
            },
        );
        shortcuts.insert(
            "threadOptionPin".to_string(),
            ShortcutConfig {
                key: "P".to_string(),
                primary: true,
                secondary: true,
                description: "Pin/Unpin note-thread".to_string(),
            },
        );
        shortcuts.insert(
            "addImage".to_string(),
            ShortcutConfig {
                key: "I".to_string(),
                primary: true,
                secondary: true,
                description: "Add image".to_string(),
            },
        );
        shortcuts.insert(
            "addImageFromUrl".to_string(),
            ShortcutConfig {
                // Not "U": IBus grabs Ctrl+Shift+U globally for Unicode input
                // on Linux, so the keypress never reaches the webview.
                key: "W".to_string(),
                primary: true,
                secondary: true,
                description: "Add image from URL".to_string(),
            },
        );
        shortcuts.insert(
            "unpinThread".to_string(),
            ShortcutConfig {
                key: "U".to_string(),
                primary: true,
                secondary: false,
                description: "Unpin thread".to_string(),
            },
        );
        //
        shortcuts.insert(
            "toggleBold".to_string(),
            ShortcutConfig {
                key: "B".to_string(),
                primary: true,
                secondary: false,
                description: "Toggle bold formatting".to_string(),
            },
        );
        shortcuts.insert(
            "toggleItalic".to_string(),
            ShortcutConfig {
                key: "I".to_string(),
                primary: true,
                secondary: false,
                description: "Toggle italic formatting".to_string(),
            },
        );
        shortcuts.insert(
            "toggleStrikethrough".to_string(),
            ShortcutConfig {
                key: "X".to_string(),
                primary: true,
                secondary: true,
                description: "Toggle strikethrough formatting".to_string(),
            },
        );
        shortcuts.insert(
            "toggleCode".to_string(),
            ShortcutConfig {
                key: "E".to_string(),
                primary: true,
                secondary: false,
                description: "Toggle code formatting".to_string(),
            },
        );
        shortcuts.insert(
            "toggleBlockquote".to_string(),
            ShortcutConfig {
                key: "Q".to_string(),
                primary: true,
                secondary: true,
                description: "Toggle blockquote formatting".to_string(),
            },
        );
        shortcuts.insert(
            "toggleLink".to_string(),
            ShortcutConfig {
                key: "K".to_string(),
                primary: true,
                secondary: true,
                description: "Toggle link formatting".to_string(),
            },
        );
        shortcuts.insert(
            "copySelection".to_string(),
            ShortcutConfig {
                key: "C".to_string(),
                primary: true,
                secondary: false,
                description: "Copy selected text".to_string(),
            },
        );
        shortcuts.insert(
            "aggregationPrevEntry".to_string(),
            ShortcutConfig {
                key: "ArrowRight,ArrowUp".to_string(),
                primary: true,
                secondary: true,
                description: "Previous aggregation entry".to_string(),
            },
        );
        shortcuts.insert(
            "aggregationNextEntry".to_string(),
            ShortcutConfig {
                key: "ArrowLeft,ArrowDown".to_string(),
                primary: true,
                secondary: true,
                description: "Next aggregation entry".to_string(),
            },
        );

        Self {
            notes_folder,
            locale: "en".to_string(),
            theme: "lobby".to_string(),
            remember_app_layout: true,
            notes_list_layout: "masonry".to_string(),
            remember_settings: true,
            search_mode: "general".to_string(),
            search_is_fuzzy: true,
            search_selected_tag: None,
            sidebar_open: true,
            control_center_width: 22.0, // Default 22rem
            default_thread_name: None,
            use_default_thread_name: true,
            identicon_style: "dotmatrix".to_string(),
            thread_shortcuts_mode: "navigation".to_string(),
            date_format_style: "medium".to_string(),
            heatmap_layout: "columns".to_string(),
            text_copy_mode: "markdown".to_string(),
            floating_toolbar_enabled: true,
            allow_manual_note_creation: true,
            shortcuts,
            font_family: None,
            use_custom_font: false,
        }
    }
}

impl AppConfig {
    /// Returns the absolute path to the configuration file.
    pub fn get_config_path() -> PathBuf {
        utils::app_data::get_app_data_dir().join("config.json")
    }

    /// Loads the configuration from disk, creating a default one if it doesn't exist.
    pub fn load() -> Self {
        let config_path = Self::get_config_path();

        if config_path.exists() {
            match std::fs::read_to_string(&config_path) {
                Ok(config_content) => match serde_json::from_str::<AppConfig>(&config_content) {
                    Ok(mut config) => {
                        config.merge_missing_shortcuts();
                        config
                    }
                    Err(_) => {
                        let config = AppConfig::default();
                        config.save();
                        config
                    }
                },
                Err(_) => {
                    let config = AppConfig::default();
                    config.save();
                    config
                }
            }
        } else {
            let config = AppConfig::default();
            config.save();
            config
        }
    }

    /// Adds default shortcuts that are missing from a loaded configuration.
    ///
    /// This lets newly introduced shortcuts work for existing users without
    /// overwriting their customized ones.
    pub fn merge_missing_shortcuts(&mut self) {
        let defaults = AppConfig::default();
        for (action, shortcut) in defaults.shortcuts {
            self.shortcuts.entry(action).or_insert(shortcut);
        }
    }

    /// Persists the current configuration to disk as a JSON file.
    pub fn save(&self) {
        let config_path = Self::get_config_path();

        if let Some(parent) = config_path.parent() {
            let _ = std::fs::create_dir_all(parent);
        }

        if let Ok(config_content) = serde_json::to_string_pretty(self) {
            let _ = std::fs::write(&config_path, config_content);
        }
    }
}

///
/// Unit Tests
///
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_default_values() {
        let config = AppConfig::default();

        assert_eq!(config.locale, "en");
        assert_eq!(config.theme, "lobby");
        assert_eq!(config.heatmap_layout, "columns");
        assert_eq!(config.notes_list_layout, "masonry");
        assert!(config.remember_app_layout);
        assert!(config.search_is_fuzzy);
        assert!(config.sidebar_open);
        assert!(!config.use_custom_font);
        assert!(config.font_family.is_none());
        assert!(config.search_selected_tag.is_none());
    }

    #[test]
    fn test_default_notes_folder_under_home() {
        let config = AppConfig::default();
        let home = crate::utils::app_data::get_home_dir();

        assert_eq!(config.notes_folder, home.join("notes"));
    }

    #[test]
    fn test_default_shortcuts_populated() {
        let config = AppConfig::default();

        assert!(config.shortcuts.contains_key("toggleSearch"));
        assert!(config.shortcuts.contains_key("toggleSettings"));
        assert!(config.shortcuts.contains_key("copySelection"));

        let search = &config.shortcuts["toggleSearch"];
        assert_eq!(search.key, "K");
        assert!(search.primary);
        assert!(!search.secondary);

        let close = &config.shortcuts["closePopup"];
        assert_eq!(close.key, "Escape");
        assert!(!close.primary);
    }

    #[test]
    fn test_config_path_ends_with_config_json() {
        let path = AppConfig::get_config_path();

        assert_eq!(path.file_name(), Some(std::ffi::OsStr::new("config.json")));
    }

    #[test]
    fn test_merge_missing_shortcuts_adds_missing_keeps_custom() {
        let mut config = AppConfig::default();

        // Simulate a user-customized shortcut and a config saved before
        // createNote existed
        config.shortcuts.insert(
            "toggleSearch".to_string(),
            ShortcutConfig {
                key: "S".to_string(),
                primary: true,
                secondary: false,
                description: "Custom".to_string(),
            },
        );
        config.shortcuts.remove("createNote");

        config.merge_missing_shortcuts();

        // Custom shortcut is untouched
        assert_eq!(config.shortcuts["toggleSearch"].key, "S");

        // Missing shortcut is restored with its default
        let create = &config.shortcuts["createNote"];
        assert_eq!(create.key, "N");
        assert!(create.primary);
        assert!(!create.secondary);
    }

    #[test]
    fn test_deserialize_config_without_heatmap_layout_uses_default() {
        // Configs saved before the heatmap layout setting existed must still
        // deserialize instead of falling back to factory defaults.
        let config = AppConfig::default();
        let mut json = serde_json::to_value(&config).expect("Failed to serialize");
        json.as_object_mut().unwrap().remove("heatmapLayout");

        let restored: AppConfig =
            serde_json::from_value(json).expect("Failed to deserialize config");

        assert_eq!(restored.heatmap_layout, "columns");
        assert_eq!(restored.locale, config.locale);
        assert_eq!(restored.theme, config.theme);
    }

    #[test]
    fn test_config_serde_roundtrip() {
        let config = AppConfig::default();

        let json = serde_json::to_string(&config).expect("Failed to serialize");
        let restored: AppConfig = serde_json::from_str(&json).expect("Failed to deserialize");

        assert_eq!(restored.locale, config.locale);
        assert_eq!(restored.theme, config.theme);
        assert_eq!(restored.notes_folder, config.notes_folder);
        assert_eq!(restored.search_is_fuzzy, config.search_is_fuzzy);
        assert_eq!(restored.shortcuts.len(), config.shortcuts.len());
    }

    #[test]
    fn test_shortcut_config_serde_roundtrip() {
        let shortcut = ShortcutConfig {
            key: "X".to_string(),
            primary: true,
            secondary: true,
            description: "Test shortcut".to_string(),
        };

        let json = serde_json::to_string(&shortcut).expect("Failed to serialize");
        let restored: ShortcutConfig = serde_json::from_str(&json).expect("Failed to deserialize");

        assert_eq!(restored.key, shortcut.key);
        assert_eq!(restored.primary, shortcut.primary);
        assert_eq!(restored.secondary, shortcut.secondary);
        assert_eq!(restored.description, shortcut.description);
    }
}
