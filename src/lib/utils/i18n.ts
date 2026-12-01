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
	length: "long" | "short" | "narrow" = "long",
	currentLocale: string,
): string => {
	// 2024-01-01 was a Monday
	const date = new Date(Date.UTC(2024, 0, 1 + index));
	return new Intl.DateTimeFormat(currentLocale, { weekday: length }).format(
		date,
	);
};

/**
 * Sort/display key for a note: the `created` metadata date when present,
 * otherwise the date encoded in the note filename.
 */
export const noteDateKey = (created: string | null, filename: string): string =>
	created ?? filename.replace(/[.]md$/, "");

/**
 * Parses a 'YYYY-MM-DD' note date string as a local Date at midnight.
 * Returns null for invalid input. (Avoids the UTC parsing of `new Date(str)`.)
 */
export const parseNoteDate = (dateStr: string): Date | null => {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
	if (!match) return null;
	const date = new Date(
		Number(match[1]),
		Number(match[2]) - 1,
		Number(match[3]),
	);
	return Number.isNaN(date.getTime()) ? null : date;
};

/**
 * Formats a Date as a local 'YYYY-MM-DD' string (inverse of parseNoteDate).
 */
export const localDateStr = (date: Date): string => {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
};

/**
 * Formats a 'YYYY-MM-DD' note date string for display in the given locale
 * (e.g. "Jan 5"). Falls back to the raw string for invalid dates.
 */
export const formatNoteDate = (
	dateStr: string,
	currentLocale: string,
): string => {
	const date = parseNoteDate(dateStr);
	if (!date) return dateStr;
	return new Intl.DateTimeFormat(currentLocale, {
		month: "short",
		day: "numeric",
	}).format(date);
};
