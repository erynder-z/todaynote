import type { Mark, Node as PMNode } from "@milkdown/kit/prose/model";
import type { EditorState } from "@milkdown/kit/prose/state";
import type { SelectionStateResult } from "#lib/interfaces/formatter.ts";
import { isInBlockquote } from "#lib/utils/blockquote.ts";

/**
 * Finds the first link mark in a given range
 */
export const findLinkMarkInRange = (
	state: EditorState,
	from: number,
	to: number,
): Mark | null => {
	let found: Mark | null = null;
	state.doc.nodesBetween(from, to, (node: PMNode) => {
		const m = node.marks.find((m: Mark) => m.type.name === "link");
		if (m) found = m;
	});
	return found;
};

/**
 * Computes the formatting state for the current selection.
 * Pure function — takes the editor state and whether the link input is active,
 * returns the mark states and active link URL.
 */
export const computeSelectionState = (
	state: EditorState,
	showLinkInput: boolean,
): SelectionStateResult => {
	const { from, to, $from: fromPos } = state.selection;

	const strong = state.schema.marks.strong;
	const emphasis = state.schema.marks.emphasis;
	const strike_through = state.schema.marks.strike_through;
	const inlineCode = state.schema.marks.inlineCode;
	const link = state.schema.marks.link;

	const isBold = strong
		? state.doc.rangeHasMark(from, to, strong) ||
			fromPos.marks().some((m: Mark) => m.type.name === "strong")
		: false;
	const isItalic = emphasis
		? state.doc.rangeHasMark(from, to, emphasis) ||
			fromPos.marks().some((m: Mark) => m.type.name === "emphasis")
		: false;
	const isStrikethrough = strike_through
		? state.doc.rangeHasMark(from, to, strike_through) ||
			fromPos.marks().some((m: Mark) => m.type.name === "strike_through")
		: false;

	const codeBlock = state.schema.nodes.code_block;
	const blockquote = state.schema.nodes.blockquote;
	const isInInlineCode = inlineCode
		? state.doc.rangeHasMark(from, to, inlineCode) ||
			fromPos.marks().some((m: Mark) => m.type.name === "inlineCode")
		: false;
	const isInCodeBlock = codeBlock ? fromPos.parent.type === codeBlock : false;
	const isCode = isInInlineCode || isInCodeBlock;
	const isQuote = blockquote ? isInBlockquote(state) : false;
	const isLink = link
		? state.doc.rangeHasMark(from, to, link) ||
			fromPos.marks().some((m: Mark) => m.type.name === "link")
		: false;

	// Extract active link URL if we're not currently editing it
	let linkUrl = "";
	if (!showLinkInput) {
		const linkMark = link
			? fromPos.marks().find((m: Mark) => m.type.name === "link") ||
				(from !== to && state.doc.rangeHasMark(from, to, link)
					? findLinkMarkInRange(state, from, to)
					: null)
			: null;
		linkUrl = linkMark ? linkMark.attrs.href || "" : "";
	}

	return {
		isBold,
		isItalic,
		isStrikethrough,
		isCode,
		isQuote,
		isLink,
		linkUrl,
	};
};
