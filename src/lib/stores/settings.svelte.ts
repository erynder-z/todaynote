import { invoke } from "@tauri-apps/api/core";
import type { AppPayload } from "#lib/interfaces/appState.ts";
import type { ShortcutConfig } from "#lib/interfaces/input.ts";
import type { NoteContentResponse } from "#lib/interfaces/notes.ts";
import type { AppSettings } from "#lib/interfaces/settings.ts";
import type { ShortcutAction } from "#lib/types/input.ts";
import { appInitializer } from "#lib/utils/appSetup.ts";
import { sessionState } from "./sessionState.svelte";

/**
 * Manages application-wide user settings and persists them to the backend.
 */
export class SettingsStore {
	notesFolder = $state("");
	locale = $state("en");
	theme = $state("lobby");
	rememberAppLayout = $state(true);
	notesListLayout = $state<"list" | "masonry">("list");
	rememberSettings = $state(true);
	searchMode = $state<"general" | "threads" | "date">("general");
	searchIsFuzzy = $state(true);
	searchSelectedTag = $state<string | null>(null);
	sidebarOpen = $state(true);
	controlCenterWidth = $state(22);
	defaultThreadName = $state<string | null>(null);
	useDefaultThreadName = $state(true);
	identiconStyle = $state<"dotmatrix" | "round" | "none">("dotmatrix");
	threadShortcutsMode = $state<"navigation" | "actions">("navigation");
	dateFormatStyle = $state<"medium" | "narrow">("medium");
	heatmapLayout = $state<"columns" | "months">("columns");
	textCopyMode = $state<"plain" | "markdown">("markdown");
	floatingToolbarEnabled = $state(true);
	allowManualNoteCreation = $state(true);
	fontFamily = $state<string | null>(null);
	useCustomFont = $state(false);
	shortcuts = $state<Partial<Record<ShortcutAction, ShortcutConfig>>>({});

	/**
	 * Private promise chain to ensure saves happen sequentially.
	 */
	#saveQueue = Promise.resolve(true);

	/**
	 * Returns a plain object representing the current settings state.
	 */
	serialize(): AppSettings {
		return {
			notesFolder: this.notesFolder,
			locale: this.locale,
			theme: this.theme,
			rememberAppLayout: this.rememberAppLayout,
			notesListLayout: this.notesListLayout,
			rememberSettings: this.rememberSettings,
			searchMode: this.searchMode,
			searchIsFuzzy: this.searchIsFuzzy,
			searchSelectedTag: this.searchSelectedTag,
			sidebarOpen: this.sidebarOpen,
			controlCenterWidth: this.controlCenterWidth,
			defaultThreadName: this.defaultThreadName,
			useDefaultThreadName: this.useDefaultThreadName,
			identiconStyle: this.identiconStyle,
			threadShortcutsMode: this.threadShortcutsMode,
			dateFormatStyle: this.dateFormatStyle,
			heatmapLayout: this.heatmapLayout,
			textCopyMode: this.textCopyMode,
			floatingToolbarEnabled: this.floatingToolbarEnabled,
			allowManualNoteCreation: this.allowManualNoteCreation,
			fontFamily: this.fontFamily,
			useCustomFont: this.useCustomFont,
			shortcuts: this.shortcuts,
		};
	}

	/**
	 * Updates the configuration in the backend and reflects changes in the UI.
	 * All saves are queued and processed sequentially.
	 * Updates local state optimistically.
	 */
	async save(updates: Partial<AppSettings>): Promise<boolean> {
		Object.assign(this, updates);

		this.#saveQueue = this.#saveQueue.then(async () => {
			try {
				const updatedState: AppPayload = await invoke("update_config", {
					newConfig: this.serialize(),
				});

				appInitializer.syncFullAppState(updatedState);

				// If turning OFF "Remember Settings", just save the preference
				// The actual reset will happen on next app launch
				if (updates.rememberSettings === false) {
					// Don't reset current settings immediately - just save the preference
					// Settings will be reset to defaults on next app launch
				}

				return true;
			} catch (error) {
				console.error("Error saving settings:", error);
				return false;
			}
		});

		return this.#saveQueue;
	}

	/**
	 * Granular setter for sidebar visibility that handles conditional persistence.
	 */
	async setSidebarOpen(open: boolean): Promise<boolean> {
		if (this.rememberSettings) return await this.save({ sidebarOpen: open });

		this.sidebarOpen = open;
		return true;
	}

	/**
	 * Granular setter for control center width that handles conditional persistence.
	 */
	async setControlCenterWidth(width: number): Promise<boolean> {
		if (this.rememberAppLayout)
			return await this.save({ controlCenterWidth: width });

		this.controlCenterWidth = width;
		return true;
	}

	/**
	 * Granular setter for layout that handles conditional persistence.
	 */
	async setNotesListLayout(layout: "list" | "masonry"): Promise<boolean> {
		if (this.rememberSettings)
			return await this.save({ notesListLayout: layout });

		this.notesListLayout = layout;
		return true;
	}

	/**
	 * Granular setter for search mode that handles conditional persistence.
	 */
	async setSearchMode(mode: "general" | "threads" | "date"): Promise<boolean> {
		if (this.rememberSettings) return await this.save({ searchMode: mode });

		this.searchMode = mode;
		return true;
	}

	/**
	 * Granular setter for fuzzy search that handles conditional persistence.
	 */
	async setSearchIsFuzzy(isFuzzy: boolean): Promise<boolean> {
		if (this.rememberSettings)
			return await this.save({ searchIsFuzzy: isFuzzy });

		this.searchIsFuzzy = isFuzzy;
		return true;
	}

	/**
	 * Granular setter for selected tag that handles conditional persistence.
	 */
	async setSearchSelectedTag(tag: string | null): Promise<boolean> {
		if (this.rememberSettings)
			return await this.save({ searchSelectedTag: tag });

		this.searchSelectedTag = tag;
		return true;
	}

	/**
	 * Granular setter for identicon style that handles conditional persistence.
	 */
	async set_identicon_style(
		style: "dotmatrix" | "round" | "none",
	): Promise<boolean> {
		if (this.rememberSettings)
			return await this.save({ identiconStyle: style });

		this.identiconStyle = style;
		return true;
	}

	/**
	 * Granular setter for thread shortcuts mode that handles conditional persistence.
	 */
	async saveThreadShortcutsMode(
		mode: "navigation" | "actions",
	): Promise<boolean> {
		if (this.rememberSettings)
			return await this.save({ threadShortcutsMode: mode });

		this.threadShortcutsMode = mode;
		return true;
	}

	/**
	 * Granular setter for date format style that handles conditional persistence.
	 */
	async saveDateFormatStyle(style: "medium" | "narrow"): Promise<boolean> {
		if (this.rememberSettings)
			return await this.save({ dateFormatStyle: style });

		this.dateFormatStyle = style;
		return true;
	}

	/**
	 * Granular setter for the activity heatmap layout that handles conditional persistence.
	 */
	async saveHeatmapLayout(layout: "columns" | "months"): Promise<boolean> {
		if (this.rememberSettings)
			return await this.save({ heatmapLayout: layout });

		this.heatmapLayout = layout;
		return true;
	}

	/**
	 * Granular setter for the text copy mode that handles conditional persistence.
	 */
	async saveTextCopyMode(mode: "plain" | "markdown"): Promise<boolean> {
		if (this.rememberSettings) return await this.save({ textCopyMode: mode });

		this.textCopyMode = mode;
		return true;
	}

	/**
	 * Granular setter for floating toolbar enabled state that handles conditional persistence.
	 */
	async saveFloatingToolbarEnabled(enabled: boolean): Promise<boolean> {
		if (this.rememberSettings)
			return await this.save({ floatingToolbarEnabled: enabled });

		this.floatingToolbarEnabled = enabled;
		return true;
	}

	/**
	 * Granular setter for font family that handles conditional persistence.
	 */
	async saveFontFamily(fontFamily: string | null): Promise<boolean> {
		if (this.rememberSettings)
			return await this.save({
				fontFamily,
				useCustomFont: fontFamily !== null,
			});

		this.fontFamily = fontFamily;
		this.useCustomFont = fontFamily !== null;
		return true;
	}

	/**
	 * Granular setter for use custom font that handles conditional persistence.
	 * When disabling custom font, also resets the font family to null.
	 */
	async saveUseCustomFont(useCustom: boolean): Promise<boolean> {
		if (this.rememberSettings) {
			// If disabling custom font, reset fontFamily to null
			const updates: Partial<AppSettings> = { useCustomFont: useCustom };
			if (!useCustom) updates.fontFamily = null;

			return await this.save(updates);
		}

		this.useCustomFont = useCustom;
		if (!useCustom) this.fontFamily = null;

		return true;
	}

	/**
	 * Resets remembered settings to their default values.
	 */
	async resetToDefaults(preserveRememberSettings = false) {
		try {
			await invoke("reset_config_to_defaults");

			const initialState: AppPayload = await invoke("initialize_app");
			appInitializer.syncFullAppState(initialState);

			// If we're turning off rememberSettings, preserve that state
			if (preserveRememberSettings) {
				this.rememberSettings = false;
			}

			return true;
		} catch (error) {
			console.error("Error resetting settings to defaults:", error);
			return false;
		}
	}

	/**
	 * Updates the content of the currently active note in the UI.
	 */
	updateNoteContent(updatedContent: NoteContentResponse) {
		sessionState.todayNoteContent = updatedContent;
	}

	/**
	 * Switches the root notes folder and resets the application state accordingly.
	 */
	async switchNotesFolder(path: string) {
		try {
			const newState: AppPayload = await invoke("switch_notes_folder", {
				path,
			});

			if (newState.notesFolder) appInitializer.syncFullAppState(newState, true);

			sessionState.activePopup = null;

			return true;
		} catch (error) {
			console.error("Error switching notes folder:", error);
			return false;
		}
	}
}

export const settings = new SettingsStore();
