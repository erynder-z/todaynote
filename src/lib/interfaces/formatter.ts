import type { Editor } from "@milkdown/kit/core";
import type { ShortcutAction, ShortcutCallback } from "#lib/types/input.ts";

export interface SelectionStateResult {
	isBold: boolean;
	isItalic: boolean;
	isStrikethrough: boolean;
	isCode: boolean;
	isQuote: boolean;
	isLink: boolean;
	linkUrl: string;
}

export interface FormatterShortcutsOptions {
	getEditorInstance: () => Editor | null;
	getShowLinkInput: () => boolean;
	getVisible: () => boolean;
	onHideToolbar: () => boolean;
	toolbarHandlers: Partial<Record<ShortcutAction, ShortcutCallback>>;
	editorHandlers: Partial<Record<ShortcutAction, ShortcutCallback>>;
}
