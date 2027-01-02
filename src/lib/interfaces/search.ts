import type { ListNavigator } from "#lib/stores/listNav.svelte.ts";
import type { SearchMode } from "#lib/types/other.ts";
import type {
	SearchResult,
	TagSearchResult,
	ThreadSearchResult,
} from "./notes";

export interface GeneralQuery {
	kind: "notes" | "threads" | "tagFilter";
	text: string;
	showTagPopup: boolean;
}

export interface SearchControllerDeps {
	onSelectNote: (result: SearchResult) => void | Promise<void>;
	onSelectThread: (thread: ThreadSearchResult) => void | Promise<void>;
}

export interface SearchKeyboardDeps {
	getPopupOpen: () => boolean;
	getTagPopupItems: () => TagSearchResult[];
	getPopupIndex: () => number;
	setPopupIndex: (index: number) => void;
	getResultsLength: () => number;
	getSearchMode: () => SearchMode;
	getNotesListLayout: () => "list" | "masonry";
	getMasonryLayout: () => { handleKey: (e: KeyboardEvent) => boolean } | null;
	getDateSearch: () => { handleKey: (e: KeyboardEvent) => boolean } | null;
	getNav: () => ListNavigator;
	onCloseTagPopup: () => void;
	onSelectTagFromPopup: (tag: TagSearchResult) => void;
}

export interface TagPopupStoreDeps {
	getQuery: () => string;
	setQuery: (query: string) => void;
	getGeneralTags: () => string[];
	setGeneralTags: (tags: string[]) => void;
	getSearchMode: () => SearchMode;
	onPerformSearch: () => void;
}

export interface CalendarKeyboardDeps {
	getSelectedDate: () => string | null;
	getFocusedDate: () => string | null;
	getYear: () => number;
	getToday: () => Date;
	getLayout: () => "columns" | "months";
	hasNotesOn: (date: string) => boolean;
	onFocusDate: (date: string) => void;
	onSelectDay: (date: string) => void;
	onEscape: () => void;
	handleNavKey: (e: KeyboardEvent) => boolean;
}
