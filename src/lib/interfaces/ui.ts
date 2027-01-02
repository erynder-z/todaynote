import type { Snippet } from "svelte";
import type { ListNavigator } from "#lib/stores/listNav.svelte.ts";
import type { ShortcutAction } from "../types/input.ts";
import type { ModalSize, ToastType } from "../types/ui.ts";
import type { ShortcutConfig } from "./input.ts";
import type {
	FormattedNote,
	SearchResult,
	ThreadAggregationItem,
	ThreadSearchResult,
} from "./notes";

export interface LayoutToggleProps {
	onLayoutChange: (layout: "list" | "masonry") => void;
	disabled?: boolean;
}

export interface SearchInputProps {
	query: string;
	isFuzzy: boolean;
	searchMode: string;
	selectedTags: string[];
	onInput: () => void;
	onRemoveTag: (tag: string) => void;
	onClearQuery: () => void;
	onToggleFuzzy?: () => void;
}

export interface SearchResultsContainerProps {
	results: SearchResult[] | ThreadSearchResult[];
	searchMode: "notes" | "threads";
	selectedTags: string[];
	query: string;
	nav: ListNavigator;
	masonryLayout: { handleKey: (e: KeyboardEvent) => boolean } | null;
	onSelectNote: (result: SearchResult) => Promise<void>;
	onSelectThread: (thread: ThreadSearchResult) => Promise<void>;
}

export interface SearchStatusViewProps {
	isSearching: boolean;
	hasResults: boolean;
	query: string;
	selectedTags: string[];
}

export interface IdentIconProps {
	title?: string;
	size?: number;
	style?: "dotmatrix" | "round" | "none";
}

export interface TimelineKindIconProps {
	kind: string;
}

export interface AggregationTimelineProps {
	items: ThreadAggregationItem[];
	activeIndex: number;
	onSelect: (index: number) => void;
}

export interface TimelinePointsOptions {
	locale: string;
	formatItemDate: (item: ThreadAggregationItem) => string;
}

export interface IdentIconVariantProps {
	title?: string;
	size?: string; // relative units
}

export interface ModalProps {
	title?: string;
	children: Snippet;
	size?: ModalSize;
	showLayoutToggle?: boolean;
	layoutToggleDisabled?: boolean;
}

export interface ToastProps {
	t: Toast;
}

export interface ShortcutItemProps {
	description: string;
	shortcut?: ShortcutConfig;
	uppercase?: boolean;
}

export type PasswordMode = "export" | "import";

export interface PasswordPromptProps {
	mode: PasswordMode;
	onConfirm: (password: string) => void;
	onCancel: () => void;
}

export interface NoteResultItemProps {
	result: SearchResult;
	query: string;
	variant: "list" | "masonry";
}

export interface ThreadTagResultItemProps {
	item: ThreadSearchResult;
	variant: "list" | "masonry";
}

export interface DateSearchProps {
	onSelectNote: (note: FormattedNote) => void;
	/** Number of notes of the currently selected day (bindable, for the footer). */
	count: number;
}

export interface ShortcutHint {
	label: string;
	key?: string;
	action?: ShortcutAction;
	primary?: boolean;
	secondary?: boolean;
}

export interface ToastAction {
	label: string;
	onClick: () => void;
}

export interface Toast {
	id: string;
	message: string;
	type: ToastType;
	duration?: number;
	action?: ToastAction;
}

export interface DayCell {
	date: string;
	words: number;
	chars: number;
	notes: number;
	level: number;
	future: boolean;
	outside: boolean;
}

export interface TimelinePoint {
	index: number;
	left: number;
	kind: string;
	dateLabel: string;
	title: string;
}

export interface DisplayPoint {
	left: number;
	indices: number[];
	kind: string;
	dateLabel: string;
	title: string;
}

export interface CalendarCell {
	date: string;
	outside: boolean;
	future: boolean;
}

export interface CalendarColumn {
	label: string;
	days: CalendarCell[];
}

export interface CalendarMonth {
	label: string;
	days: CalendarCell[];
}
