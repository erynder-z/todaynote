import type { CalendarKeyboardDeps } from "#lib/interfaces/search.ts";
import { localDateStr, parseNoteDate } from "#lib/utils/i18n.ts";

/**
 * Computes the new focused date when moving by the given number of days,
 * clamped to the displayed year and not beyond today. Returns null when
 * the move is out of bounds (focus stays unchanged).
 */
export const moveFocusDate = (
	focusedDate: string | null,
	days: number,
	year: number,
	today: Date,
): string | null => {
	let base = parseNoteDate(focusedDate ?? "") ?? today;
	if (base.getFullYear() !== year) base = new Date(year, 0, 1);
	const d = new Date(base);
	d.setDate(d.getDate() + days);
	if (d.getFullYear() !== year || d.getTime() > today.getTime()) return null;
	return localDateStr(d);
};

/**
 * Creates the keyboard handler for the date-search calendar.
 *
 * With a day selected, Escape returns to the calendar and all other keys
 * go to the day-list navigator. Otherwise arrows move the calendar focus
 * (step size depends on the heatmap layout) and Enter selects the focused
 * day when it has notes. Component state is accessed through the deps
 * getters so reactive values are always current.
 */
export const createCalendarKeyboardHandler = (deps: CalendarKeyboardDeps) => {
	const moveFocus = (days: number) => {
		const next = moveFocusDate(
			deps.getFocusedDate(),
			days,
			deps.getYear(),
			deps.getToday(),
		);
		if (next !== null) deps.onFocusDate(next);
	};

	const handleKey = (e: KeyboardEvent): boolean => {
		if (deps.getSelectedDate()) {
			if (e.key === "Escape") {
				e.preventDefault();
				deps.onEscape();
				return true;
			}
			return deps.handleNavKey(e);
		}
		// The columns layout lays weeks out as columns and weekdays as rows, so
		// left/right move by a week and up/down by a single day. The months
		// layout inverts this: weeks are rows and weekdays are columns within
		// each month block.
		const layout = deps.getLayout();
		const horizontalStep = layout === "columns" ? 7 : 1;
		const verticalStep = layout === "columns" ? 1 : 7;
		switch (e.key) {
			case "ArrowLeft":
				e.preventDefault();
				moveFocus(-horizontalStep);
				return true;
			case "ArrowRight":
				e.preventDefault();
				moveFocus(horizontalStep);
				return true;
			case "ArrowUp":
				e.preventDefault();
				moveFocus(-verticalStep);
				return true;
			case "ArrowDown":
				e.preventDefault();
				moveFocus(verticalStep);
				return true;
			case "Enter": {
				const date = deps.getFocusedDate() ?? localDateStr(deps.getToday());
				if (deps.hasNotesOn(date)) {
					e.preventDefault();
					deps.onSelectDay(date);
					return true;
				}
				return false;
			}
		}
		return false;
	};

	return { handleKey };
};
