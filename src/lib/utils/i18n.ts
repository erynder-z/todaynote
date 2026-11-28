import { invoke } from "@tauri-apps/api/core";
import { derived, writable } from "svelte/store";
import type { LocaleInfo } from "#lib/interfaces/locale.ts";

/**
 * Holds the current key-value pairs for translations.
 */
export const translations = writable<Record<string, string>>({});

/**
 * The currently active locale ID (e.g., 'en', 'de').
 */
export const locale = writable<string>("en");

/**
 * List of locales supported by the application.
 */
export const availableLocales = writable<LocaleInfo[]>([]);

/**
 * Fetches new translation data from the backend and updates the stores.
 */
export const updateTranslations = async (newLocale: string) => {
	try {
		const newTranslations: Record<string, string> = await invoke(
			"get_translations",
			{
				locale: newLocale,
			},
		);
		translations.set(newTranslations);
		locale.set(newLocale);
	} catch (error) {
		console.error("Failed to fetch translations:", error);
	}
};

/**
 * A derived store providing a translation function 't' that supports variable interpolation.
 * Usage: $t('key', { variable: 'value' })
 */
export const t = derived(translations, ($translations) => {
	return (key: string, vars: Record<string, string | number> = {}) => {
		let text = $translations[key] || key;

		Object.keys(vars).forEach((v) => {
			text = text.split(`{{${v}}}`).join(String(vars[v]));
		});

		return text;
	};
});

/**
 * Returns a localized weekday name for a given index (0 = Monday, 6 = Sunday).
 */
export const getWeekdayName = (
	index: number,
	length: "long" | "short" = "long",
	currentLocale: string,
): string => {
	// 2024-01-01 was a Monday
	const date = new Date(Date.UTC(2024, 0, 1 + index));
	return new Intl.DateTimeFormat(currentLocale, { weekday: length }).format(
		date,
	);
};
