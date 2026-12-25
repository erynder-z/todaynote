/**
 * Computes the position of a floating element relative to an anchor rect,
 * with viewport clamping and flip-above/below logic.
 */

import type {
	FloatingPositionOptions,
	FloatingPositionResult,
} from "#lib/interfaces/editor.ts";

export const computeFloatingPosition = (
	options: FloatingPositionOptions,
): FloatingPositionResult => {
	const {
		anchorRect: rect,
		floatingWidth: width,
		floatingHeight: height,
		viewportWidth,
		viewportHeight,
		safeMargin = 12,
		spacing = 6,
		horizontalAlign = "left",
		preferBelow = true,
	} = options;

	// Anchor scrolled fully out of view
	if (rect.bottom < 0 || rect.top > viewportHeight) {
		return { x: 0, y: 0, positionBelow: false, offscreen: true };
	}

	// Horizontal clamping
	let x: number;
	if (horizontalAlign === "center") {
		const idealX = rect.left + rect.width / 2;
		const minX = width / 2 + safeMargin;
		const maxX = viewportWidth - width / 2 - safeMargin;
		x =
			maxX < minX ? viewportWidth / 2 : Math.max(minX, Math.min(idealX, maxX));
	} else {
		const maxX = viewportWidth - width - safeMargin;
		x =
			maxX < safeMargin
				? Math.max(safeMargin, (viewportWidth - width) / 2)
				: Math.max(safeMargin, Math.min(rect.left, maxX));
	}

	// Vertical: flip above/below based on available space
	const belowY = rect.bottom + spacing;
	const aboveY = rect.top - height - spacing;
	const fitsBelow = belowY + height <= viewportHeight - safeMargin;
	const fitsAbove = aboveY >= safeMargin;

	let y: number;
	let positionBelow: boolean;

	if (preferBelow) {
		if (fitsBelow) {
			y = belowY;
			positionBelow = true;
		} else if (fitsAbove) {
			y = aboveY;
			positionBelow = false;
		} else {
			// Neither fits: clamp to bottom of viewport
			y = Math.max(safeMargin, viewportHeight - height - safeMargin);
			positionBelow = false;
		}
	} else {
		if (fitsAbove) {
			y = aboveY;
			positionBelow = false;
		} else {
			y = belowY;
			positionBelow = true;
		}
	}

	return { x, y, positionBelow, offscreen: false };
};
