import type { ThreadBoundaries } from "#lib/types/other.ts";
import { stripMarkdown } from "#lib/utils/markdown.ts";

/**
 * Returns the raw content lines of a thread: everything between the
 * `!!!` header line (startLine, excluded) and the thread's end line.
 */
const threadContentLines = (
	content: string,
	thread: ThreadBoundaries,
): string[] => content.split("\n").slice(thread.startLine + 1, thread.endLine);

/**
 * Whether a thread has any non-empty content lines beyond its header.
 */
export const threadHasContent = (
	content: string | null | undefined,
	thread: ThreadBoundaries,
): boolean => {
	if (!content) return false;
	return threadContentLines(content, thread).some(
		(line) => line.trim().length > 0,
	);
};

/**
 * Extracts the raw markdown content of a thread (header excluded).
 */
export const extractThreadContent = (
	content: string,
	thread: ThreadBoundaries,
): string => threadContentLines(content, thread).join("\n");

/**
 * Extracts a thread's content and strips markdown formatting,
 * ready for clipboard copy.
 */
export const threadContentToPlainText = (
	content: string,
	thread: ThreadBoundaries,
): string => stripMarkdown(extractThreadContent(content, thread));
