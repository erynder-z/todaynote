import { lift, wrapIn } from "@milkdown/kit/prose/commands";
import type { EditorState, Transaction } from "@milkdown/kit/prose/state";

/**
 * Checks if the selection is inside a blockquote
 */
export const isInBlockquote = (state: EditorState): boolean => {
	const { $from: fromPos } = state.selection;
	const blockquoteType = state.schema.nodes.blockquote;
	if (!blockquoteType) return false;

	for (let depth = fromPos.depth; depth > 0; depth--) {
		if (fromPos.node(depth).type === blockquoteType) {
			return true;
		}
	}
	return false;
};

/**
 * Toggles wrapping the selection in a blockquote.
 * Lifts out of the blockquote if already inside one, wraps otherwise.
 */
export const toggleBlockquoteFormatting = (
	state: EditorState,
	dispatch: (tr: Transaction) => void,
): void => {
	const blockquoteType = state.schema.nodes.blockquote;
	if (!blockquoteType) return;

	if (isInBlockquote(state)) {
		lift(state, dispatch);
	} else {
		wrapIn(blockquoteType)(state, dispatch);
	}
};
