import type { FindControllerOptions } from "#lib/interfaces/editor.ts";
import { sessionState } from "#lib/stores/sessionState.svelte.ts";
import { DOMObserver } from "#lib/utils/domObserver.ts";
import { FindInElement } from "#lib/utils/findInElement.ts";
import { Highlighter } from "#lib/utils/highlighter.ts";

/**
 * Orchestrates find-in-note search. Owns the `searchResults` and
 * `currentIndex` state read by the component template, plus the debounced
 * re-search, DOM observation, match navigation, and highlight management.
 *
 * The search query is accessed through a getter callback so the reactive
 * component state is always current, including inside debounced callbacks.
 */
export class FindController {
	searchResults = $state<Range[]>([]);
	currentIndex = $state(0);

	private searchTimeout: ReturnType<typeof setTimeout> | null = null;
	private readonly observer = new DOMObserver();
	private readonly highlightService = new Highlighter();
	private readonly findService: FindInElement;

	constructor(private readonly options: FindControllerOptions) {
		this.findService = new FindInElement(() => this.getTargetElement());
	}

	/**
	 * Determine active target element for searching.
	 */
	private getTargetElement(): HTMLElement | null {
		if (sessionState.activePopup === "threadAggregation")
			return document.querySelector(".aggregation-container");

		return document.querySelector(".editor-main");
	}

	/**
	 * Apply highlights for the current results and active match.
	 */
	private updateHighlights(): void {
		this.highlightService.applyHighlights(
			this.searchResults,
			this.currentIndex,
		);
	}

	private scrollToActiveMatch(): void {
		const activeRange = this.searchResults[this.currentIndex];
		if (!activeRange) return;

		activeRange.startContainer.parentElement?.scrollIntoView({
			block: "center",
			behavior: "smooth",
		});
	}

	/**
	 * Perform a new search.
	 */
	performSearch(scrollToMatch = true): void {
		this.highlightService.clearHighlights();

		this.searchResults = this.findService.search(this.options.getQuery());

		if (this.searchResults.length === 0) {
			this.currentIndex = 0;
			return;
		}

		if (this.currentIndex >= this.searchResults.length) this.currentIndex = 0;

		this.updateHighlights();
		if (scrollToMatch) this.scrollToActiveMatch();
	}

	/**
	 * Debounced re-search for editor DOM mutations: keeps results and
	 * highlights in sync while typing in the note without a full-DOM scan per
	 * keystroke and without moving the scroll position.
	 */
	private scheduleSearch(): void {
		if (this.searchTimeout) clearTimeout(this.searchTimeout);
		this.searchTimeout = setTimeout(() => {
			this.searchTimeout = null;
			this.performSearch(false);
		}, 200);
	}

	/**
	 * Start observing DOM changes.
	 */
	setupObserver(): void {
		const target = this.getTargetElement();

		if (!target) {
			this.observer.disconnect();
			return;
		}

		this.observer.observe(target, () => this.scheduleSearch());
	}

	/**
	 * Navigate to next match.
	 */
	nextMatch(): void {
		if (this.searchResults.length === 0) return;

		this.currentIndex = (this.currentIndex + 1) % this.searchResults.length;
		this.updateHighlights();
		this.scrollToActiveMatch();
	}

	/**
	 * Navigate to previous match.
	 */
	prevMatch(): void {
		if (this.searchResults.length === 0) return;

		this.currentIndex =
			(this.currentIndex - 1 + this.searchResults.length) %
			this.searchResults.length;

		this.updateHighlights();
		this.scrollToActiveMatch();
	}

	/**
	 * Reset the search state.
	 */
	resetSearch(): void {
		if (this.searchTimeout) {
			clearTimeout(this.searchTimeout);
			this.searchTimeout = null;
		}
		this.highlightService.clearHighlights();
		this.searchResults = [];
		this.currentIndex = 0;
		this.observer.disconnect();
	}

	/**
	 * Release all resources (called on component destroy).
	 */
	cleanup(): void {
		this.resetSearch();
		this.highlightService.cleanup();
	}
}
