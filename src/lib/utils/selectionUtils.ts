/**
 * Walks up the DOM tree from `node` looking for an ancestor HTMLElement
 * carrying the given class.
 */
const hasAncestorWithClass = (
	node: Node | null,
	className: string,
): boolean => {
	let curr = node;
	while (curr) {
		if (curr instanceof HTMLElement && curr.classList.contains(className))
			return true;

		curr = curr.parentNode;
	}
	return false;
};

/**
 * Checks if a DOM node is inside the editor wrapper.
 */
export const isNodeInEditor = (
	node: Node | null,
	editorWrapperClass: string,
): boolean => hasAncestorWithClass(node, editorWrapperClass);

/**
 * Checks if a DOM node is inside a thread marker.
 */
export const isNodeInThreadMarker = (node: Node | null): boolean =>
	hasAncestorWithClass(node, "thread-marker");

/**
 * Checks if a DOM node is inside a block-level image figure.
 */
export const isNodeInImageFigure = (node: Node | null): boolean =>
	hasAncestorWithClass(node, "img-figure");

/**
 * Checks if the selection is inside the Milkdown editor.
 */
export const isSelectionInEditor = (
	selection: Selection | null,
	editorWrapperClass: string,
): boolean =>
	!!selection?.anchorNode &&
	isNodeInEditor(selection.anchorNode, editorWrapperClass);

/**
 * Checks if the selection is inside a thread marker.
 */
export const isSelectionInThreadMarker = (
	selection: Selection | null,
): boolean =>
	!!selection?.anchorNode && isNodeInThreadMarker(selection.anchorNode);

/**
 * Checks if the selection is inside a block-level image figure.
 */
export const isSelectionInImageFigure = (
	selection: Selection | null,
): boolean =>
	!!selection?.anchorNode && isNodeInImageFigure(selection.anchorNode);
