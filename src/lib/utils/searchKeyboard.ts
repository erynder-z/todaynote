import type { SearchKeyboardDeps } from "#lib/interfaces/search.ts";

/**
 * Handles masonry layout key events if applicable.
 * Returns true if the event was handled, false otherwise.
 */
const shouldHandleMasonryKey = (
	e: KeyboardEvent,
	deps: SearchKeyboardDeps,
): boolean => {
	const masonryLayout = deps.getMasonryLayout();
	return (
		deps.getNotesListLayout() === "masonry" &&
		masonryLayout !== null &&
		masonryLayout.handleKey(e)
	);
};

/**
 * Creates the keyboard routing handler for the search component.
 *
 * While the # tag popup is open it owns the keyboard: arrows move the
 * highlight, Enter picks a tag, Escape dismisses. Printable keys fall
 * through to the input, which dismisses the popup via onInput.
 *
 * Date mode owns its own keyboard handling (calendar + day list).
 * Otherwise, masonry layout gets first chance, then the list navigator.
 */
export const createSearchKeyboardHandler = (deps: SearchKeyboardDeps) => {
	const handleKeydown = (e: KeyboardEvent): void => {
		if (deps.getPopupOpen()) {
			if (e.key === "Escape") {
				e.preventDefault();
				deps.onCloseTagPopup();
				return;
			}
			const items = deps.getTagPopupItems();
			const count = items.length;
			const popupIndex = deps.getPopupIndex();
			if (count > 0 && e.key === "ArrowDown") {
				e.preventDefault();
				deps.setPopupIndex((popupIndex + 1) % count);
				return;
			}
			if (count > 0 && e.key === "ArrowUp") {
				e.preventDefault();
				deps.setPopupIndex((popupIndex - 1 + count) % count);
				return;
			}
			if (e.key === "Enter" && items[popupIndex]) {
				e.preventDefault();
				deps.onSelectTagFromPopup(items[popupIndex]);
				return;
			}
		}

		// Date mode owns its own keyboard handling (calendar + day list)
		if (deps.getSearchMode() === "date") {
			deps.getDateSearch()?.handleKey(e);
			return;
		}

		if (deps.getResultsLength() === 0) return;

		if (shouldHandleMasonryKey(e, deps)) return;
		deps.getNav().handleKey(e);
	};

	return { handleKeydown };
};
