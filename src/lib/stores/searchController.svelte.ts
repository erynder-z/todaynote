import type {
	SearchResult,
	ThreadSearchResult,
} from "#lib/interfaces/notes.ts";
import type { SearchControllerDeps } from "#lib/interfaces/search.ts";
import { ListNavigator } from "#lib/stores/listNav.svelte.ts";
import { settings } from "#lib/stores/settings.svelte.ts";
import { TagPopupStore } from "#lib/stores/tagPopup.svelte.ts";
import type { SearchMode } from "#lib/types/other.ts";
import { notesService } from "#lib/utils/notes.ts";
import { parseGeneralQuery } from "#lib/utils/search.ts";

/**
 * Owns search state and coordinates mode dispatch, debouncing, the tag popup,
 * and result navigation. Note and thread opening are injected by the component
 * so this controller remains independent of session and popup behavior.
 */
export class SearchController {
	query = $state("");
	results = $state<SearchResult[] | ThreadSearchResult[]>([]);
	isSearching = $state(false);
	generalTags = $state<string[]>([]);
	resultMode = $state<"notes" | "threads">("notes");

	readonly tagPopup: TagPopupStore;
	readonly nav: ListNavigator;

	private searchId = 0;
	private debounceTimer: ReturnType<typeof setTimeout> | null = null;

	constructor(private deps: SearchControllerDeps) {
		this.tagPopup = new TagPopupStore({
			getQuery: () => this.query,
			setQuery: (query) => (this.query = query),
			getGeneralTags: () => this.generalTags,
			setGeneralTags: (tags) => (this.generalTags = tags),
			getSearchMode: () => settings.searchMode,
			onPerformSearch: () => {
				void this.performSearch();
			},
		});

		this.nav = new ListNavigator(
			() => this.results.length,
			(index) => {
				if (this.effectiveMode === "threads") {
					void this.deps.onSelectThread(
						this.results[index] as ThreadSearchResult,
					);
				} else {
					void this.deps.onSelectNote(this.results[index] as SearchResult);
				}
			},
		);
	}

	/** Result type used for rendering and selection. */
	get effectiveMode(): "notes" | "threads" {
		return settings.searchMode === "threads" ||
			(settings.searchMode === "general" && this.resultMode === "threads")
			? "threads"
			: "notes";
	}

	/** Tab to highlight: a "/" query in general mode counts as threads mode. */
	get activeTabMode(): SearchMode {
		return settings.searchMode !== "general"
			? settings.searchMode
			: parseGeneralQuery(this.query).kind === "threads"
				? "threads"
				: "general";
	}

	setSearchMode(mode: SearchMode): void {
		// Clicking the already-active tab must not wipe a "/" thread query.
		if (mode === this.activeTabMode) return;
		settings.setSearchMode(mode);
		this.generalTags = [];
		this.query = "";
		this.results = [];
		void this.performSearch();
	}

	/**
	 * Performs the search operation based on the current query and mode.
	 * Debounced via onInput to prevent excessive API calls.
	 */
	async performSearch(): Promise<void> {
		const id = ++this.searchId;

		if (
			settings.searchMode === "date" ||
			(!this.query.trim() &&
				settings.searchMode === "general" &&
				this.generalTags.length === 0)
		) {
			this.results = [];
			this.tagPopup.items = [];
			this.isSearching = false;
			this.nav.reset();
			return;
		}

		this.isSearching = true;
		try {
			const { searchMode, searchIsFuzzy } = settings;
			const parsed =
				searchMode === "general" ? parseGeneralQuery(this.query) : null;

			const searchActions: Record<
				SearchMode,
				() => Promise<SearchResult[] | ThreadSearchResult[]>
			> = {
				threads: () => notesService.searchThreads(this.query, searchIsFuzzy),
				// Date mode renders its own view and never uses `results`.
				date: async () => [],
				general: async () => {
					if (!parsed)
						return notesService.searchNotes(this.query, searchIsFuzzy);
					if (parsed.kind === "threads")
						return notesService.searchThreads(parsed.text, searchIsFuzzy);
					if (parsed.kind === "tagFilter")
						this.tagPopup.items = await notesService.searchTags(
							"",
							searchIsFuzzy,
						);
					if (this.generalTags.length > 0)
						return notesService.searchNotesByTags(
							this.generalTags,
							parsed.text,
							searchIsFuzzy,
						);
					return notesService.searchNotes(parsed.text, searchIsFuzzy);
				},
			};

			const data = await searchActions[searchMode]();

			if (id === this.searchId) {
				this.results = data;
				if (parsed)
					this.resultMode = parsed.kind === "threads" ? "threads" : "notes";
				if (!parsed?.showTagPopup) this.tagPopup.items = [];
				this.tagPopup.index = parsed?.showTagPopup ? 0 : -1;
			}
		} catch (error) {
			console.error("Search error:", error);
			if (id === this.searchId) this.results = [];
		} finally {
			if (id === this.searchId) {
				this.isSearching = false;
				this.nav.reset();
			}
		}
	}

	/**
	 * Handles input changes with debouncing. In "general" mode, typing past
	 * the # trigger dismisses the tag popup and strips the # prefix, so the
	 * popup forces a select-or-dismiss.
	 */
	onInput(): void {
		if (
			settings.searchMode === "general" &&
			this.query.length > 1 &&
			this.query.startsWith("#")
		) {
			this.query = this.query.slice(1);
		}
		if (this.debounceTimer) clearTimeout(this.debounceTimer);
		this.debounceTimer = setTimeout(() => {
			void this.performSearch();
		}, 200);
	}

	removeTag(tag: string): void {
		this.generalTags = this.generalTags.filter((t) => t !== tag);
		void this.performSearch();
	}

	clearQuery(): void {
		this.query = "";
		void this.performSearch();
	}
}
