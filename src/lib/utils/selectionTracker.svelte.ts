import { editorViewCtx } from "@milkdown/kit/core";
import type { Ctx } from "@milkdown/kit/ctx";
import { NodeSelection } from "@milkdown/kit/prose/state";
import type { SelectionTrackerOptions } from "#lib/interfaces/editor.ts";
import { computeFloatingPosition } from "#lib/utils/floatingPosition.ts";
import { rafCoalesce } from "#lib/utils/rafCoalesce.ts";
import {
	isNodeInEditor,
	isSelectionInEditor,
	isSelectionInImageFigure,
	isSelectionInThreadMarker,
} from "#lib/utils/selectionUtils.ts";

/**
 * Checks if the current selection is valid (non-empty and not collapsed).
 */
const isSelectionValid = (selection: Selection | null): boolean => {
	if (!selection) return false;
	return !selection.isCollapsed && !!selection.toString().trim();
};

/**
 * Tracks DOM selection changes and manages the floating toolbar's visibility
 * and position. Owns the `visible`, `x`, and `y` state read by the component
 * template, plus the selection-change detection, event listener wiring, and
 * RAF coalescing.
 *
 * Component props are accessed through getter callbacks so reactive values
 * (editor instance, link input state, container element) are always current.
 *
 * Must be instantiated during component initialization (registers $effects).
 */
export class SelectionTracker {
	visible = $state(false);
	x = $state(0);
	y = $state(0);

	private isSelecting = false;
	private isKeyboardSelecting = false;

	// Track dismissed selections to prevent toolbar from reappearing immediately
	private dismissedSelectionKey = "";

	private readonly options: SelectionTrackerOptions;

	private readonly selectionChange = rafCoalesce(() =>
		this.runSelectionChange(),
	);
	private readonly reposition = rafCoalesce(() => this.repositionToolbar());

	constructor(options: SelectionTrackerOptions) {
		this.options = options;

		// Recalculate layout metrics on mount/re-position after container becomes available in DOM
		$effect(() => {
			if (this.visible && this.options.getContainer()) {
				const selection = window.getSelection();
				if (selection && !selection.isCollapsed) {
					this.positionToolbar(selection);
				}
			}
		});

		// Watch for changes in container dimensions (e.g. switching between buttons and form)
		$effect(() => {
			const el = this.options.getContainer();
			if (this.visible && el) {
				const observer = new ResizeObserver(() => {
					const newWidth = el.offsetWidth;
					const viewportWidth = window.innerWidth;
					const safeMargin = 12;
					const minX = newWidth / 2 + safeMargin;
					const maxX = viewportWidth - newWidth / 2 - safeMargin;
					this.x = Math.max(minX, Math.min(this.x, maxX));
				});
				observer.observe(el);
				return () => observer.disconnect();
			}
		});

		// Register selection and interaction event listeners
		$effect(() => {
			document.addEventListener("selectionchange", this.handleSelectionChange);
			window.addEventListener("resize", this.handleScrollOrResize);
			document.addEventListener("scroll", this.handleScrollOrResize, true);

			const handleMouseDown = (e: MouseEvent) => {
				this.isSelecting = true;

				const container = this.options.getContainer();
				// Close toolbar if clicking outside both the toolbar and editor
				if (
					this.visible &&
					container &&
					!container.contains(e.target as Node)
				) {
					if (
						!isNodeInEditor(
							e.target as Node,
							this.options.getEditorWrapperClass(),
						)
					)
						this.visible = false;
				}
			};

			const handleMouseUp = () => {
				this.isSelecting = false;
				this.showPendingToolbar();
			};

			const handleKeyDown = (e: KeyboardEvent) => {
				// Removed Escape handler - now handled centrally in NoteFormatter
				if (
					e.shiftKey &&
					["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
				) {
					this.isKeyboardSelecting = true;
					this.isSelecting = true;
				}
			};

			const handleKeyUp = (e: KeyboardEvent) => {
				if (e.key === "Shift" && this.isKeyboardSelecting) {
					this.isKeyboardSelecting = false;
					this.isSelecting = false;
					this.showPendingToolbar();
				}
			};

			window.addEventListener("mousedown", handleMouseDown);
			window.addEventListener("mouseup", handleMouseUp);
			document.addEventListener("keydown", handleKeyDown);
			document.addEventListener("keyup", handleKeyUp);

			return () => {
				document.removeEventListener(
					"selectionchange",
					this.handleSelectionChange,
				);
				window.removeEventListener("resize", this.handleScrollOrResize);
				document.removeEventListener("scroll", this.handleScrollOrResize, true);
				window.removeEventListener("mousedown", handleMouseDown);
				window.removeEventListener("mouseup", handleMouseUp);
				document.removeEventListener("keydown", handleKeyDown);
				document.removeEventListener("keyup", handleKeyUp);
				this.selectionChange.cancel();
				this.reposition.cancel();
			};
		});
	}

	/**
	 * Gets the current ProseMirror selection and generates a unique key
	 */
	private getCurrentSelectionKey(): string {
		const editorInstance = this.options.getEditorInstance();
		if (!editorInstance) return "";

		try {
			let key = "";
			editorInstance.action((ctx: Ctx) => {
				const view = ctx.get(editorViewCtx);
				const { from, to } = view.state.selection;
				key = `${from}:${to}`;
			});
			return key;
		} catch (e) {
			console.warn("Failed to get current selection key:", e);
			return "";
		}
	}

	/**
	 * Hide the toolbar and mark current selection as dismissed.
	 * Uses ProseMirror's selection for stable identification.
	 */
	hide(): void {
		this.dismissedSelectionKey = this.getCurrentSelectionKey();
		this.visible = false;
	}

	/**
	 * Show the toolbar if the current selection is in the editor.
	 * Clears the dismissed selection when explicitly showing.
	 */
	show(): void {
		this.dismissedSelectionKey = "";
		const selection = window.getSelection();
		if (
			selection &&
			!selection.isCollapsed &&
			isSelectionInEditor(selection, this.options.getEditorWrapperClass())
		) {
			this.positionToolbar(selection);
			this.visible = true;
		}
	}

	/**
	 * Checks if ProseMirror's selection is a node selection on a block-level image.
	 */
	private isImageNodeSelected(): boolean {
		const editorInstance = this.options.getEditorInstance();
		if (!editorInstance) return false;

		try {
			let imageSelected = false;
			editorInstance.action((ctx: Ctx) => {
				const { selection } = ctx.get(editorViewCtx).state;
				imageSelected =
					selection instanceof NodeSelection &&
					selection.node.type.name === "image-block";
			});
			return imageSelected;
		} catch (e) {
			console.warn("Failed to check image node selection:", e);
			return false;
		}
	}

	/**
	 * Positions the toolbar above or below the current selection.
	 */
	private positionToolbar(selection: Selection): void {
		if (selection.rangeCount === 0) {
			this.visible = false;
			return;
		}

		const range = selection.getRangeAt(0);
		const container = this.options.getContainer();

		const result = computeFloatingPosition({
			anchorRect: range.getBoundingClientRect(),
			floatingWidth: container ? container.offsetWidth : 250,
			floatingHeight: container ? container.offsetHeight : 40,
			viewportWidth: window.innerWidth,
			viewportHeight: window.innerHeight,
			spacing: 8,
			horizontalAlign: "center",
			preferBelow: false,
		});

		if (result.offscreen) {
			this.visible = false;
			return;
		}

		this.x = result.x;
		this.y = result.y;
	}

	/**
	 * Runs the actual selection-change logic. On Linux this is coalesced to at
	 * most one run per animation frame: selectionchange fires very frequently
	 * in WebKitGTK and each run does ProseMirror actions plus a forced layout
	 * (getBoundingClientRect in positionToolbar).
	 */
	private runSelectionChange(): void {
		// Show/hide floating toolbar based on selection state and link input activity
		const domSelection = window.getSelection();

		if (
			!domSelection ||
			isSelectionInThreadMarker(domSelection) ||
			isSelectionInImageFigure(domSelection) ||
			this.isImageNodeSelected()
		) {
			this.visible = false;
			return;
		}

		if (this.isSelecting) {
			this.visible = false;
			return;
		}

		// Check if this selection has been dismissed
		const currentSelectionKey = this.getCurrentSelectionKey();
		if (this.dismissedSelectionKey === currentSelectionKey) {
			this.visible = false;
			return;
		}

		// If selection changed from dismissed one, clear the dismissal
		if (
			this.dismissedSelectionKey &&
			this.dismissedSelectionKey !== currentSelectionKey
		)
			this.dismissedSelectionKey = "";

		// Check if selection is in editor or if link input is active
		const selectionInEditor = isSelectionInEditor(
			domSelection,
			this.options.getEditorWrapperClass(),
		);
		const selectionValid = isSelectionValid(domSelection);

		// Case 1: Selection is valid and in editor - show toolbar normally
		if (selectionValid && selectionInEditor) {
			this.positionToolbar(domSelection);
			if (!this.visible) {
				this.visible = true;
			}
			return;
		}

		// Case 2: Link input is active - keep toolbar visible regardless of selection
		if (this.options.getLinkInputActive()) {
			if (selectionInEditor) {
				this.positionToolbar(domSelection);
			}
			if (!this.visible) {
				this.visible = true;
			}
			return;
		}

		// Case 3: Selection is collapsed or not in editor, and link input is not active
		// Don't hide if an element inside the toolbar has focus (e.g., the link input).
		// This prevents the toolbar from closing when the user is typing in the link
		// input and a selectionchange event fires from the input's cursor movement.
		const container = this.options.getContainer();
		if (
			container &&
			document.activeElement &&
			container.contains(document.activeElement)
		)
			return;

		if (this.visible) this.visible = false;
	}

	private handleSelectionChange = () => {
		const domSelection = window.getSelection();
		if (
			domSelection?.isCollapsed &&
			!this.options.getLinkInputActive() &&
			!this.visible
		)
			return;
		this.selectionChange.schedule();
	};

	private repositionToolbar(): void {
		const selection = window.getSelection();
		if (selection && isSelectionValid(selection)) {
			this.positionToolbar(selection);
		}
	}

	/**
	 * Repositioning handler for scroll and resize events. On Linux, coalesce to one reposition per frame.
	 */
	private handleScrollOrResize = () => {
		if (!this.visible) return;
		this.reposition.schedule();
	};

	/**
	 * Shows the toolbar with the pending selection after mouse/key release
	 */
	private showPendingToolbar(): void {
		if (this.isSelecting) return;
		const selection = window.getSelection();
		if (
			selection &&
			isSelectionValid(selection) &&
			isSelectionInEditor(selection, this.options.getEditorWrapperClass()) &&
			!isSelectionInThreadMarker(selection) &&
			!isSelectionInImageFigure(selection) &&
			!this.isImageNodeSelected()
		) {
			this.positionToolbar(selection);
			this.visible = true;
		}
	}
}
