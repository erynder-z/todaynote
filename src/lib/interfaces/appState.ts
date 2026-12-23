import type { ShortcutAction } from "../types/input.ts";
import type { PopupType } from "../types/ui.ts";
import type { EditorService } from "../utils/editor.ts";
import type { ShortcutConfig } from "./input.ts";
import type { LocaleInfo } from "./locale.ts";
import type {
	NoteContentResponse,
	NoteThread,
	ThreadAggregationResult,
} from "./notes";
import type { ThemeInfo } from "./settings";

export interface SessionState {
	pendingThreadJump: string | null;
	todayNotePath: string | null;
	todayNoteContent: NoteContentResponse | null;
	aggregatedThread: ThreadAggregationResult | null;
	threadViewContent: string | null;
	threadViewName: string | null;
	threadViewThreadId: string | null;
	threadViewFilename: string | null;
	activePopup: PopupType;
	isMac: boolean;
	isLinux: boolean;
	sidebarOpen: boolean;
	selectedThreadForOptions: NoteThread | null;
	editorService: EditorService | null;
	threadShortcutsMode: "navigation" | "actions";
	showFindInNote: boolean;
	notesVersion: number;
}

export interface AppPayload {
	notesFolder: string | null;
	locale: string;
	theme: string;
	rememberAppLayout: boolean;
	notesListLayout: "list" | "masonry";
	rememberSettings: boolean;
	searchMode: "general" | "threads" | "date";
	searchIsFuzzy: boolean;
	searchSelectedTag: string | null;
	sidebarOpen: boolean;
	defaultThreadName: string | null;
	useDefaultThreadName: boolean;
	identiconStyle: "dotmatrix" | "round" | "none";
	threadShortcutsMode: "navigation" | "actions";
	dateFormatStyle: "medium" | "narrow";
	heatmapLayout: "columns" | "months";
	textCopyMode: "plain" | "markdown";
	floatingToolbarEnabled: boolean;
	allowManualNoteCreation: boolean;
	fontFamily: string | null;
	useCustomFont: boolean;
	availableLocales: LocaleInfo[] | null;
	availableThemes: ThemeInfo[] | null;
	translations: Record<string, string> | null;
	themeColors: Record<string, string> | null;
	todayNotePath: string | null;
	todayNoteContent: NoteContentResponse | null;
	isMac: boolean;
	isLinux: boolean;
	controlCenterWidth: number;
	shortcuts: Partial<Record<ShortcutAction, ShortcutConfig>>;
}
