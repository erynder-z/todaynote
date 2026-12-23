/**
 * Calendar grid helpers shared by the statistics heatmap and the
 * date-search picker.
 */

import type {
	CalendarCell,
	CalendarColumn,
	CalendarMonth,
} from "#lib/interfaces/ui.ts";
import { localDateStr, parseNoteDate } from "./i18n.ts";

/**
 * Builds Monday-aligned week columns covering the whole given year.
 * Columns start at the Monday of the week containing January 1st and end
 * with the week containing December 31st.
 */
export const buildYearColumns = (
	year: number,
	today: Date,
	currentLocale: string,
): CalendarColumn[] => {
	const start = new Date(year, 0, 1);
	start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); // back to Monday
	const yearEnd = new Date(year, 11, 31);

	const cols: CalendarColumn[] = [];
	let prevMonth = -1;
	for (let w = 0; ; w++) {
		const colStart = new Date(start);
		colStart.setDate(start.getDate() + w * 7);
		if (colStart.getTime() > yearEnd.getTime()) break;

		const days: CalendarCell[] = [];
		for (let r = 0; r < 7; r++) {
			const d = new Date(colStart);
			d.setDate(colStart.getDate() + r);
			days.push({
				date: localDateStr(d),
				outside: d.getFullYear() !== year,
				future: d.getTime() > today.getTime(),
			});
		}

		// Label the column with the month of its first in-year day.
		const firstInYear = days.find((day) => !day.outside);
		const month = firstInYear ? Number(firstInYear.date.slice(5, 7)) : -1;
		const label =
			firstInYear && month !== prevMonth
				? new Intl.DateTimeFormat(currentLocale, { month: "short" }).format(
						parseNoteDate(firstInYear.date) ?? today,
					)
				: "";
		if (month !== -1) prevMonth = month;
		cols.push({ label, days });
	}
	return cols;
};

/**
 * Builds the twelve month blocks of the given year for the calendar-style
 * heatmap layout. Each month's days are Monday-aligned and padded with
 * out-of-month cells (`outside: true`) so every block forms whole weeks
 * (the day count is always a multiple of 7).
 */
export const buildYearMonths = (
	year: number,
	today: Date,
	currentLocale: string,
): CalendarMonth[] => {
	const months: CalendarMonth[] = [];
	for (let m = 0; m < 12; m++) {
		const first = new Date(year, m, 1);
		// Back up to the Monday of the week containing the 1st.
		const start = new Date(first);
		start.setDate(first.getDate() - ((first.getDay() + 6) % 7));

		const last = new Date(year, m + 1, 0); // last day of the month
		// Advance to the Sunday of the week containing the last day.
		const end = new Date(last);
		end.setDate(last.getDate() + (6 - ((last.getDay() + 6) % 7)));

		const days: CalendarCell[] = [];
		for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
			days.push({
				date: localDateStr(d),
				outside: d.getMonth() !== m,
				future: d.getTime() > today.getTime(),
			});
		}

		const label = new Intl.DateTimeFormat(currentLocale, {
			month: "long",
		}).format(first);
		months.push({ label, days });
	}
	return months;
};
