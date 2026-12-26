import type { Node as PMNode } from "@milkdown/kit/prose/model";
import type { EditorState } from "@milkdown/kit/prose/state";

/**
 * Serializes the current selection to text for clipboard copy.
 * In markdown mode, uses the Milkdown serializer to produce raw markdown source.
 * In plain mode, extracts plain text with newlines between blocks.
 *
 * Returns null when the selection is collapsed (nothing to copy).
 */
export const serializeSelection = (
	state: EditorState,
	serializer: ((node: PMNode) => string) | null,
	textCopyMode: "plain" | "markdown",
): string | null => {
	const { from, to } = state.selection;

	if (from === to) return null;

	if (textCopyMode === "markdown" && serializer) {
		const slice = state.doc.slice(from, to);
		const doc = state.schema.topNodeType.create(null, slice.content);
		return serializer(doc);
	}

	return state.doc.textBetween(from, to, "\n");
};
