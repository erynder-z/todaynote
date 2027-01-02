import type { NoteThread } from "#lib/interfaces/notes.ts";

export type SelectionFloatingAnchorInstance = {
	hide: () => void;
	show: () => void;
};

export type SearchMode = "general" | "threads" | "date";

export type ThreadBoundaries = Pick<NoteThread, "startLine" | "endLine">;
