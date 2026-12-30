import { openNoteByFilename } from "#lib/utils/noteOpener.ts";

/**
 * Opens the original note for an internal entry link. The link URL is fake;
 * the surrounding .aggregation-list-item wrapper carries the target note in
 * its data attributes. Returns true when the event was handled.
 */
export const openFromEvent = (event: MouseEvent | KeyboardEvent): boolean => {
	const target = event.target as HTMLElement | null;
	const anchor = target?.closest("a[href]");
	if (!anchor) return false;
	if (!anchor.getAttribute("href")?.includes("todaynote.internal/open/"))
		return false;

	const item = anchor.closest(".aggregation-list-item");
	const filename = item?.getAttribute("data-filename");
	if (!filename) return false;

	void openNoteByFilename(filename, item?.getAttribute("data-thread-id") ?? "");
	return true;
};

// Handle container interactions directly to bypass ProseMirror's event loop
// (especially in readonly mode).
export const handleContainerClick = (event: MouseEvent) => {
	if (!openFromEvent(event)) return;
	event.preventDefault();
	event.stopPropagation();
};

export const handleContainerKeydown = (event: KeyboardEvent) => {
	if (event.key !== "Enter" || !openFromEvent(event)) return;
	event.preventDefault();
	event.stopPropagation();
};
