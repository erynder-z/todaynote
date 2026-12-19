/**
 * Calendar grid helpers shared by the statistics heatmap and the
 * date-search picker.
 */

import type { CalendarCell, CalendarColumn } from "#lib/interfaces/ui.ts";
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
