import type { TagSearchResult } from "#lib/interfaces/notes.ts";
import type { TagPopupStoreDeps } from "#lib/interfaces/search.ts";
import { parseGeneralQuery } from "#lib/utils/search.ts";

/**
 * Manages the # tag filter popup: the tag items displayed, the highlighted
 * index for keyboard navigation, and the select/close actions. The popup's
 * open state is derived from the query (a leading "#" opens it) and the
 * active search mode.
 */
export class TagPopupStore {
	/** Tags displayed in the popup. */
	items = $state<TagSearchResult[]>([]);

	/** Highlighted tag index for keyboard navigation. */
	index = $state(0);

	constructor(private deps: TagPopupStoreDeps) {}

	/** Whether the # tag popup is currently open. */
	get isOpen(): boolean {
		return (
			this.deps.getSearchMode() === "general" &&
			parseGeneralQuery(this.deps.getQuery()).showTagPopup
		);
	}

	/**
	 * Toggles a tag picked from the popup: adds it to the active tag chips,
	 * or removes it when it was already selected. The # prefix is stripped
	 * from the query, closing the popup.
	 */
	selectTag(tag: TagSearchResult): void {
		const tags = this.deps.getGeneralTags();
		this.deps.setGeneralTags(
			tags.includes(tag.name)
				? tags.filter((t) => t !== tag.name)
				: [...tags, tag.name],
		);
		this.deps.setQuery(parseGeneralQuery(this.deps.getQuery()).text);
		this.deps.onPerformSearch();
	}

	/**
	 * Closes the popup without applying a tag, removing the # prefix from
	 * the query.
	 */
	close(): void {
		const parsed = parseGeneralQuery(this.deps.getQuery());
		if (this.deps.getSearchMode() === "general" && parsed.showTagPopup) {
			this.deps.setQuery(parsed.text);
			this.deps.onPerformSearch();
		}
	}
}
