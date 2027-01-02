import { type Editor, editorViewCtx } from "@milkdown/kit/core";
import type { ImageNodeMapping } from "#lib/interfaces/editor.ts";

/**
 * Maps a clicked image DOM element to its image-block node in the
 * ProseMirror document. Returns null when the element does not correspond
 * to an image-block node.
 */
export const mapImageElementToNode = (
	img: HTMLImageElement,
	instance: Editor,
): ImageNodeMapping | null => {
	const view = instance.ctx.get(editorViewCtx);

	let pos = view.posAtDOM(img, 0);
	let node = view.state.doc.nodeAt(pos);
	if (node?.type.name !== "image-block") {
		const prev = view.state.doc.nodeAt(pos - 1);
		if (prev?.type.name === "image-block") {
			pos = pos - 1;
			node = prev;
		}
	}
	if (node?.type.name !== "image-block") return null;

	return {
		pos,
		size: node.attrs.size,
		align: node.attrs.align,
		caption: String(node.attrs.caption ?? ""),
	};
};

/**
 * Returns the live DOM element of the image at the given document position,
 * or null when the position no longer points at an image block.
 */
export const getImageAnchorEl = (
	pos: number,
	instance: Editor,
): HTMLElement | null => {
	const view = instance.ctx.get(editorViewCtx);
	const node = view.state.doc.nodeAt(pos);
	if (node?.type.name !== "image-block") return null;

	const dom = view.nodeDOM(pos) as HTMLElement | null;
	if (!dom) return null;
	return dom.tagName === "IMG" ? dom : (dom.querySelector("img") ?? dom);
};
