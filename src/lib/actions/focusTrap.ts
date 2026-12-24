/**
 * Creates a focus trap for the given node.
 * Restricts keyboard focus to a specific area of the page.
 * Re-calculates focusable elements on each Tab press to support dynamic content.
 * Also listens for focusin events to catch programmatic focus escapes.
 */
export const focusTrap = (node: HTMLElement) => {
	const selector =
		'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), details, [tabindex]:not([tabindex="-1"])';

	/**
	 * Handles the keydown event for the focus trap.
	 */
	const handleKeydown = (event: KeyboardEvent) => {
		if (event.key !== "Tab") return;

		const focusableElements = node.querySelectorAll<HTMLElement>(selector);

		if (focusableElements.length === 0) {
			event.preventDefault();
			return;
		}

		const firstElement = focusableElements[0];
		const lastElement = focusableElements[focusableElements.length - 1];

		if (event.shiftKey) {
			if (document.activeElement === firstElement) {
				lastElement.focus();
				event.preventDefault();
			}
		} else {
			if (document.activeElement === lastElement) {
				firstElement.focus();
				event.preventDefault();
			}
		}
	};

	/**
	 * Catches focus that lands outside the modal (e.g. programmatic .focus()
	 * calls from debounced editor updates) and redirects it back inside.
	 */
	const handleFocusIn = (event: FocusEvent) => {
		const target = event.target as HTMLElement | null;
		if (!target || node.contains(target)) return;

		// Focus escaped the modal — pull it back to the first focusable
		// element, or the modal container itself as a fallback.
		const focusableElements = node.querySelectorAll<HTMLElement>(selector);
		const fallback = focusableElements[0] ?? node;
		fallback.focus();
	};

	document.addEventListener("keydown", handleKeydown);
	document.addEventListener("focusin", handleFocusIn);

	return {
		destroy() {
			document.removeEventListener("keydown", handleKeydown);
			document.removeEventListener("focusin", handleFocusIn);
		},
	};
};
