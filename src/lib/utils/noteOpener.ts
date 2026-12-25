import { sessionState } from "#lib/stores/sessionState.svelte.ts";
import { settings } from "#lib/stores/settings.svelte.ts";
import { toast } from "#lib/stores/toast.svelte.ts";
import { notesService } from "#lib/utils/notes.ts";

/**
 * Opens a note by filename: reads its content, sets it as the active note
 * in session state, and closes any open popup.
 */
export const openNoteByFilename = async (
	filename: string,
	threadJump?: string,
): Promise<void> => {
	if (!settings.notesFolder) return;
	const path = `${settings.notesFolder}/${filename}`;
	const content = await notesService.readNoteContent(path);
	if (content !== null) {
		sessionState.todayNotePath = path;
		sessionState.todayNoteContent = content;
		sessionState.pendingThreadJump = threadJump ?? null;
		sessionState.activePopup = null;
	} else {
		toast.error("notes.error.load");
	}
};
