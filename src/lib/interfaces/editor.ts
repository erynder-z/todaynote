import type { Editor } from "@milkdown/kit/core";
import type { MilkdownPlugin } from "@milkdown/kit/ctx";
import type { Snippet } from "svelte";
import type { EditorStore } from "#lib/stores/editor.svelte.ts";
import type { SelectionFloatingAnchorInstance } from "#lib/types/other.ts";
import type { EditorService } from "#lib/utils/editor.ts";
import type { ImageAlign, ImageSize } from "#lib/utils/images.ts";
import type { NoteContentResponse } from "./notes.ts";

export interface EditorShortcutDeps {
	editor: EditorStore;
	getService: () => EditorService | null;
	getInstance: () => Editor | null;
}

export interface EditorViewProps {
	noteContent: NoteContentResponse | null;
	notePath: string | null;
}

export interface NoteEditorProps {
	noteContent: NoteContentResponse | null;
	notePath: string | null;
	editor: EditorStore;
}

export interface MilkdownEditorProps {
	content: string;
	onUpdate?: (markdown: string) => void;
	plugins?: MilkdownPlugin[];
	readonly?: boolean;
	activeThreadIndex?: number;
	onReady?: (instance: Editor) => void;
}

export interface ImageSizeMenuProps {
	container: HTMLDivElement | null;
	instance: Editor | null;
}

/**
 * Result of mapping a clicked image DOM element to its image-block node
 * in the ProseMirror document.
 */
export interface ImageNodeMapping {
	pos: number;
	size: ImageSize | null;
	align: ImageAlign | null;
	caption: string;
}

export interface FloatingToolbarProps {
	editorInstance: Editor | null;
}

export interface SelectionFloatingAnchorProps {
	children: Snippet<[boolean]>;
	editorWrapperClass?: string;
	linkInputActive?: boolean;
	editorInstance?: Editor | null;
}

export interface SelectionTrackerOptions {
	getEditorInstance: () => Editor | null | undefined;
	getEditorWrapperClass: () => string;
	getLinkInputActive: () => boolean;
	getContainer: () => HTMLDivElement | null;
}

export interface AggregationNavigatorOptions {
	getEditorWrapper: () => HTMLElement | null;
	getItemCount: () => number;
}

export interface FindControllerOptions {
	getQuery: () => string;
}

export interface NoteFormatterProps {
	editorInstance: Editor | null;
	onLinkInputActive?: (active: boolean) => void;
	anchor?: SelectionFloatingAnchorInstance | null;
	visible?: boolean;
}

export interface ToolbarButtonProps {
	path: string;
	title: string;
	active?: boolean;
	danger?: boolean;
	disabled?: boolean;
	type?: "button" | "submit" | "reset";
	onclick?: (e: MouseEvent) => void;
}

export interface LinkInputFormProps {
	linkUrl: string;
	isLink?: boolean;
	onApply: (url: string) => void;
	onCancel: () => void;
}

export interface FloatingPositionOptions {
	anchorRect: DOMRect;
	floatingWidth: number;
	floatingHeight: number;
	viewportWidth: number;
	viewportHeight: number;
	safeMargin?: number;
	spacing?: number;
	horizontalAlign?: "left" | "center";
	preferBelow?: boolean;
}

export interface FloatingPositionResult {
	x: number;
	y: number;
	positionBelow: boolean;
	offscreen: boolean;
}
