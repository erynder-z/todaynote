import type { AggregationNavigatorOptions } from "#lib/interfaces/editor.ts";

/**
 * Manages entry navigation for the thread aggregation view: programmatic
 * scrolling, keyboard stepping, and tracking the active entry during manual
 * scrolling. Owns the `activeIndex` state read by the timeline component.
 *
 * Component props are accessed through getter callbacks so reactive values
 * (editor wrapper element, item count) are always current.
 *
 * Must be instantiated during component initialization.
 */
export class AggregationNavigator {
	activeIndex = $state(0);

	private scrollRaf = 0;
	private readonly options: AggregationNavigatorOptions;

	constructor(options: AggregationNavigatorOptions) {
		this.options = options;
	}

	private getItemNodes(): HTMLElement[] {
		const wrapper = this.options.getEditorWrapper();
		return wrapper
			? Array.from(
					wrapper.querySelectorAll<HTMLElement>(".aggregation-list-item"),
				)
			: [];
	}

	/**
	 * Scrolls the editor so the given entry sits at the top. Deliberately
	 * instant (no smooth animation): the navigator then always computes the
	 * same index, so keyboard stepping can never race a mid-animation update.
	 * The node lands 4px below the top edge, inside the navigators 8px threshold.
	 */
	scrollToItem = (index: number): void => {
		const wrapper = this.options.getEditorWrapper();
		const node = this.getItemNodes()[index];
		if (!node || !wrapper) return;
		this.activeIndex = index;
		const delta =
			node.getBoundingClientRect().top - wrapper.getBoundingClientRect().top;
		wrapper.scrollTop += delta - 4;
	};

	/**
	 * Steps through the entries in reading order (top to bottom): direction 1
	 * (ArrowRight/ArrowDown) moves to the next entry, -1 to the previous one.
	 */
	stepTimeline = (direction: 1 | -1): void => {
		const count = this.options.getItemCount();
		if (count === 0) return;
		const next = Math.min(count - 1, Math.max(0, this.activeIndex + direction));
		if (next !== this.activeIndex) this.scrollToItem(next);
	};

	/**
	 * Highlights the timeline point of the entry currently at the top while
	 * scrolling manually. Programmatic scrolls are instant, so by the time
	 * this runs they already agree with activeIndex.
	 */
	handleEditorScroll = (): void => {
		if (this.scrollRaf || !this.options.getEditorWrapper()) return;
		this.scrollRaf = requestAnimationFrame(() => {
			this.scrollRaf = 0;
			const wrapper = this.options.getEditorWrapper();
			if (!wrapper) return;
			const nodes = this.getItemNodes();
			if (nodes.length === 0) return;
			const top = wrapper.getBoundingClientRect().top;
			let best = 0;
			nodes.forEach((node, index) => {
				if (node.getBoundingClientRect().top <= top + 8) best = index;
			});
			this.activeIndex = best;
		});
	};

	/**
	 * Resets the active index to the first entry. Called whenever the
	 * aggregated content changes.
	 */
	reset(): void {
		this.activeIndex = 0;
	}

	/**
	 * Cancels any pending animation frame. Called on component destroy.
	 */
	destroy(): void {
		if (this.scrollRaf) cancelAnimationFrame(this.scrollRaf);
		this.scrollRaf = 0;
	}
}
