import { sessionState } from "#lib/stores/sessionState.svelte.ts";

/**
 * Creates a coalesced callback that runs at most once per animation frame
 * on Linux (where WebKitGTK fires events very frequently and each run does
 * expensive layout work), and runs immediately on other platforms.
 *
 * Returns a `schedule` function to call from event handlers and a `cancel`
 * function for cleanup.
 */
export const rafCoalesce = (callback: () => void) => {
	let raf = 0;

	const schedule = () => {
		if (!sessionState.isLinux) {
			callback();
			return;
		}
		if (raf) return;
		raf = requestAnimationFrame(() => {
			raf = 0;
			callback();
		});
	};

	const cancel = () => {
		if (raf) cancelAnimationFrame(raf);
		raf = 0;
	};

	return { schedule, cancel };
};
