/** Color level (0-4) for a day's word count, scaled against the maximum. */
export const wordLevel = (words: number, maxWords: number): number =>
	words <= 0 ? 0 : Math.min(4, Math.ceil((words / maxWords) * 4));

/** Dot opacity for the note-count channel: every day with notes gets a
 * dot, more notes means a stronger dot. */
export const dotOpacity = (notes: number): number =>
	Math.min(0.9, 0.2 + notes * 0.15);
