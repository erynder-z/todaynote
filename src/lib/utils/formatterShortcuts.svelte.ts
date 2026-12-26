import { editorViewCtx } from "@milkdown/kit/core";
import type { FormatterShortcutsOptions } from "#lib/interfaces/formatter.ts";
import { inputManager } from "#lib/stores/input.svelte.ts";
import { useShortcuts } from "#lib/utils/shortcuts.ts";

export const EDITOR_SCOPE = "editor-formatting";
export const TOOLBAR_SCOPE = "toolbar-visible";

/**
 * Sets up scoped shortcut registration and scope activation for the note formatter.
 * Manages three concerns:
 * - Editor focus tracking (activates EDITOR_SCOPE on focus, deactivates on blur)
 * - Link input visibility (keeps EDITOR_SCOPE active while link input is open)
 * - Toolbar visibility (activates TOOLBAR_SCOPE when toolbar is visible)
 * - Escape key handling (hides toolbar when link input is closed)
 *
 * Must be called during component initialization (uses $effect and onMount).
 */
export const useFormatterShortcuts = (
	options: FormatterShortcutsOptions,
): void => {
	const {
		getEditorInstance,
		getShowLinkInput,
		getVisible,
		onHideToolbar,
		toolbarHandlers,
		editorHandlers,
	} = options;

	// Central Escape handler for the formatter
	const handleEscape = (e: KeyboardEvent) => {
		if (!getShowLinkInput()) {
			// If link input is not open, hide the toolbar
			if (onHideToolbar()) {
				e.preventDefault();
			}
		}
		// If link input is open, the input's own keydown handler will handle it
	};

	// Track editor focus to activate/deactivate editor scope
	$effect(() => {
		const editorInstance = getEditorInstance();
		if (!editorInstance) return;

		const view = editorInstance.ctx.get(editorViewCtx);
		const dom = view.dom;

		const handleFocus = () => inputManager.activateScope(EDITOR_SCOPE);
		const handleBlur = () => {
			if (getShowLinkInput()) return;

			inputManager.deactivateScope(EDITOR_SCOPE);
		};

		const handleDocumentKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				handleEscape(e);
			}
		};

		dom.addEventListener("focus", handleFocus, { capture: true });
		dom.addEventListener("blur", handleBlur, { capture: true });
		document.addEventListener("keydown", handleDocumentKeyDown, {
			capture: true,
		});

		// Check initial focus state
		if (
			document.activeElement === dom ||
			dom.contains(document.activeElement)
		) {
			inputManager.activateScope(EDITOR_SCOPE);
		}

		return () => {
			dom.removeEventListener("focus", handleFocus, { capture: true });
			dom.removeEventListener("blur", handleBlur, { capture: true });
			document.removeEventListener("keydown", handleDocumentKeyDown, {
				capture: true,
			});
			inputManager.deactivateScope(EDITOR_SCOPE);
			inputManager.deactivateScope(TOOLBAR_SCOPE);
		};
	});

	// Keep editor scope active while link input is visible
	$effect(() => {
		if (getShowLinkInput()) {
			inputManager.activateScope(EDITOR_SCOPE);
			return () => {
				// When link input is hidden, check if editor still has focus
				const editorInstance = getEditorInstance();
				if (editorInstance) {
					const view = editorInstance.ctx.get(editorViewCtx);
					if (
						document.activeElement === view.dom ||
						view.dom.contains(document.activeElement)
					) {
						inputManager.activateScope(EDITOR_SCOPE);
					} else {
						inputManager.deactivateScope(EDITOR_SCOPE);
					}
				}
			};
		}
	});

	// Activate toolbar scope only when toolbar is visible
	$effect(() => {
		if (getVisible()) {
			inputManager.activateScope(TOOLBAR_SCOPE);
			return () => {
				inputManager.deactivateScope(TOOLBAR_SCOPE);
			};
		}
	});

	// Register scoped shortcuts for editor formatting (only work when toolbar is visible)
	useShortcuts(TOOLBAR_SCOPE, toolbarHandlers, false);

	// Register editor-only shortcuts (work when editor has focus, regardless of toolbar)
	useShortcuts(EDITOR_SCOPE, editorHandlers, false);
};
