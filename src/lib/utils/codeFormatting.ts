import { toggleMark } from "@milkdown/kit/prose/commands";
import type { EditorState, Transaction } from "@milkdown/kit/prose/state";

/**
 * Toggles code formatting based on the current selection:
 * - Inside a code block: converts it back to paragraphs
 * - Multi-line selection: wraps in a code block
 * - Single-line selection: toggles inline code mark
 */
export const toggleCodeFormatting = (
	state: EditorState,
	dispatch: (tr: Transaction) => void,
): void => {
	const { from, to, $from: fromPos } = state.selection;

	const codeBlockType = state.schema.nodes.code_block;
	const inlineCodeType = state.schema.marks.inlineCode;
	const paragraphType = state.schema.nodes.paragraph;

	const isInCodeBlock = codeBlockType && fromPos.parent.type === codeBlockType;

	if (isInCodeBlock) {
		if (paragraphType) {
			const codeBlockNode = fromPos.parent;
			const textContent = codeBlockNode.textContent;
			const lines = textContent.split("\n");
			const paragraphNodes = lines.map((line) => {
				const textNode = line ? state.schema.text(line) : null;
				return paragraphType.create(null, textNode);
			});
			const startPos = fromPos.before();
			const endPos = fromPos.after();
			const tr = state.tr.replaceWith(startPos, endPos, paragraphNodes);
			dispatch(tr);
		}
	} else {
		const text = state.doc.textBetween(from, to, "\n");
		const isMultiLine =
			text.includes("\n") || fromPos.parent !== state.selection.$to.parent;

		if (isMultiLine && codeBlockType) {
			const textNode = text ? state.schema.text(text) : null;
			const newCodeBlockNode = codeBlockType.create(null, textNode);
			const tr = state.tr.replaceSelectionWith(newCodeBlockNode);
			dispatch(tr);
		} else if (inlineCodeType) {
			toggleMark(inlineCodeType)(state, dispatch);
		}
	}
};
