import { invoke } from "@tauri-apps/api/core";
import type { AppPayload } from "#lib/interfaces/appState.ts";
import { sessionState } from "../stores/sessionState.svelte";
import { settings } from "../stores/settings.svelte";
import { availableLocales, locale, translations } from "./i18n.ts";
import { applyThemeColors, availableThemes, currentTheme } from "./theme.ts";

/**
 * Manages application initialization and state synchronization.
 * Encapsulates all logic for setting up the frontend stores and UI state.
 */
export class AppInitializer {
	private initialized = false;

	/**
	 * Initializes the application by fetching state from backend and synchronizing stores.
	 */
	async initialize() {
		if (this.initialized) {
			console.warn("App already initialized");
			return;
		}

		try {
			const initialState: AppPayload = await invoke("initialize_app");
			this.syncFullAppState(initialState, true);
			this.initialized = true;

			// Small delay to ensure Svelte has finished rendering before showing the window
			setTimeout(async () => {
				await invoke("show_window");
			}, 100);
		} catch (error) {
			console.error("Failed to initialize app:", error);
			throw error; // Re-throw to allow caller to handle
		}
	}

	/**
	 * Synchronizes all frontend stores with the provided state.
	 */
	syncFullAppState(state: AppPayload, syncSession = false) {
		this.syncI18nState(state);
		this.syncThemeState(state);
		this.syncSettingsState(state);
		this.syncSessionState(state, syncSession);
	}

	/**
	 * Synchronizes translation-related stores.
	 */
	syncI18nState(state: AppPayload) {
		if (state.translations) translations.set(state.translations);
		locale.set(state.locale);
		if (state.availableLocales) availableLocales.set(state.availableLocales);
	}

	/**
	 * Synchronizes theme-related stores and applies UI colors.
	 */
	syncThemeState(state: AppPayload) {
		if (state.availableThemes) availableThemes.set(state.availableThemes);
		currentTheme.set(state.theme);
		if (state.themeColors) applyThemeColors(state.themeColors);
	}

	/**
	 * Synchronizes the global settings store.
	 */
	syncSettingsState(state: AppPayload) {
		settings.notesFolder = state.notesFolder || "";
		settings.locale = state.locale;
		settings.theme = state.theme;
		settings.rememberAppLayout = state.rememberAppLayout;
		settings.notesListLayout = state.notesListLayout;
		settings.rememberSettings = state.rememberSettings;
		settings.allowManualNoteCreation =
			state.allowManualNoteCreation !== undefined
				? state.allowManualNoteCreation
				: true;
		settings.useDefaultThreadName = state.useDefaultThreadName;
		settings.defaultThreadName = state.defaultThreadName;
		settings.useDefaultThreadName =
			state.useDefaultThreadName !== undefined
				? state.useDefaultThreadName
				: true;
		settings.shortcuts = state.shortcuts;

		// If rememberSettings is false, use default values for component settings
		// Otherwise, use the saved values from the config
		if (state.rememberSettings) {
			settings.searchMode =
				state.searchMode === "general" ||
				state.searchMode === "threads" ||
				state.searchMode === "date"
					? state.searchMode
					: "general";
			settings.searchIsFuzzy = state.searchIsFuzzy;
			settings.searchSelectedTag = state.searchSelectedTag;
			settings.sidebarOpen = state.sidebarOpen;
			settings.threadShortcutsMode = state.threadShortcutsMode || "navigation";
			settings.identiconStyle = state.identiconStyle;
			settings.dateFormatStyle = state.dateFormatStyle || "medium";
			settings.heatmapLayout =
				state.heatmapLayout === "months" ? "months" : "columns";
			settings.textCopyMode = state.textCopyMode || "markdown";
			settings.floatingToolbarEnabled =
				state.floatingToolbarEnabled !== undefined
					? state.floatingToolbarEnabled
					: true;
			settings.fontFamily = state.fontFamily || null;
			settings.useCustomFont = state.useCustomFont || false;
		} else {
			// Use default values for component settings
			settings.searchMode = "general";
			settings.searchIsFuzzy = true;
			settings.searchSelectedTag = null;
			settings.sidebarOpen = true;
			settings.threadShortcutsMode = "navigation";
			settings.identiconStyle = "dotmatrix";
			settings.dateFormatStyle = "medium";
			settings.heatmapLayout = "columns";
			settings.floatingToolbarEnabled = true;
			settings.fontFamily = null;
			settings.useCustomFont = false;
		}

		const width = state.controlCenterWidth;
		settings.controlCenterWidth = width > 100 ? width / 16 : width;
	}

	/**
	 * Synchronizes the application's runtime state (active note, etc.).
	 */
	syncSessionState(state: AppPayload, syncSession = false) {
		sessionState.isMac = state.isMac;
		sessionState.isLinux = state.isLinux;
		// Flag the root element so global CSS can apply Linux/WebKitGTK
		// performance overrides (see routes/+page.svelte).
		if (typeof document !== "undefined")
			document.documentElement.classList.toggle("linux", state.isLinux);
		if (state.notesFolder) {
			if (syncSession || !sessionState.todayNotePath) {
				sessionState.todayNotePath = state.todayNotePath;
				sessionState.todayNoteContent = state.todayNoteContent;
				sessionState.pendingThreadJump = null;
			}

			// Initialize sidebar state from settings if in horizontal layout
			if (typeof window !== "undefined" && window.innerWidth > 1024)
				sessionState.sidebarOpen = state.sidebarOpen;
		}

		// Initialize thread shortcuts mode from settings
		sessionState.threadShortcutsMode =
			state.threadShortcutsMode || "navigation";
	}
}

/**
 * Singleton instance for convenience, maintaining backward compatibility
 */
export const appInitializer = new AppInitializer();
