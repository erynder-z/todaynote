import { sessionState } from "../stores/sessionState.svelte.ts";
import { resolveImageSrc } from "./images.ts";

/**
 * Observes an editor container for image changes.
 *
 * Inline images typed as markdown reference relative paths; block-level
 * images are handled by their node view (imageBlockPlugin), which resolves
 * srcs itself, so this only rewrites the remaining inline ones into
 * asset-protocol URLs. On Linux (WebKitGTK) it also applies lazy/async
 * loading hints, since WebKitGTK decodes every image in the note eagerly.
 *
 * Reports via onHasImages whether the document currently contains a
 * block-level image (the ImageSizeMenu is only mounted while it does).
 *
 * Returns a cleanup function that disconnects the observer.
 */
export const observeEditorImages = (
	el: HTMLElement,
	onHasImages: (hasImages: boolean) => void,
): (() => void) => {
	/**
	 * Rewrite one inline image's relative src into an asset-protocol URL.
	 * data-resolved guards against re-resolving the same src while a
	 * resolve is in flight or after it completed.
	 */
	const rewriteImage = (img: HTMLImageElement) => {
		if (img.dataset.type === "image-block") return;

		const src = img.getAttribute("src") ?? "";
		if (!src.startsWith("images/")) return;
		if (img.dataset.resolved === src) return;

		img.dataset.resolved = src;
		const [path] = src.split("#");
		resolveImageSrc(path).then((resolved) => {
			if (img.getAttribute("src") === src) img.setAttribute("src", resolved);
		});
	};

	/**
	 * WebKitGTK on Linux decodes every image in the note eagerly; lazy +
	 * async hints defer off-screen images until they are scrolled near.
	 */
	const applyImageHints = (img: HTMLImageElement) => {
		if (!sessionState.isLinux) return;
		if (!img.hasAttribute("loading")) img.setAttribute("loading", "lazy");
		if (!img.hasAttribute("decoding")) img.setAttribute("decoding", "async");
	};

	/** Collect img elements in an added subtree, including the node itself. */
	const collectImages = (node: Node, out: HTMLImageElement[]) => {
		if (node.nodeType !== Node.ELEMENT_NODE) return;

		const element = node as HTMLElement;
		if (element.tagName === "IMG") {
			out.push(element as HTMLImageElement);
			return;
		}

		for (const img of element.querySelectorAll("img"))
			out.push(img as HTMLImageElement);
	};

	const isImageBlock = (node: Node): boolean => {
		if (node.nodeType !== Node.ELEMENT_NODE) return false;

		const element = node as HTMLElement;
		return (
			element.matches('img[data-type="image-block"]') ||
			!!element.querySelector('img[data-type="image-block"]')
		);
	};

	const hasImageBlock = () => !!el.querySelector('img[data-type="image-block"]');

	// WebKitGTK on Linux: the observer fires on every keystroke, so
	// coalesce pending mutations into a single rAF pass over all imgs
	// instead of walking every mutation with per-node querySelectorAll.
	let linuxFlushRaf = 0;
	const flushImagesLinux = () => {
		linuxFlushRaf = 0;
		for (const img of el.querySelectorAll("img")) {
			applyImageHints(img as HTMLImageElement);
			rewriteImage(img as HTMLImageElement);
		}
		onHasImages(hasImageBlock());
	};

	const observer = new MutationObserver((mutations) => {
		if (sessionState.isLinux) {
			if (!linuxFlushRaf)
				linuxFlushRaf = requestAnimationFrame(flushImagesLinux);
			return;
		}

		const images: HTMLImageElement[] = [];
		let imageBlockChanged = false;

		for (const mutation of mutations) {
			if (mutation.type === "attributes") {
				// src changed on an existing img (attributeFilter: ['src'])
				if (mutation.target instanceof HTMLImageElement)
					images.push(mutation.target);
				continue;
			}

			for (const node of mutation.addedNodes) {
				if (isImageBlock(node)) imageBlockChanged = true;
				collectImages(node, images);
			}
			for (const node of mutation.removedNodes) {
				if (isImageBlock(node)) imageBlockChanged = true;
			}
		}

		// Bail out early: mutations that touched no image need no work.
		if (images.length === 0 && !imageBlockChanged) return;

		for (const img of images) {
			applyImageHints(img);
			rewriteImage(img);
		}

		if (imageBlockChanged) onHasImages(hasImageBlock());
	});

	observer.observe(el, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ["src"],
	});

	// Initial pass over the whole editor (runs once per mount).
	for (const img of el.querySelectorAll("img")) {
		applyImageHints(img as HTMLImageElement);
		rewriteImage(img as HTMLImageElement);
	}
	onHasImages(hasImageBlock());

	return () => {
		observer.disconnect();
		if (linuxFlushRaf) cancelAnimationFrame(linuxFlushRaf);
	};
};
