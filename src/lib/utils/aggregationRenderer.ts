import type { ThreadAggregationItem } from "#lib/interfaces/notes.ts";

export const createInternalLink = (filename: string, threadId: string) =>
	`https://todaynote.internal/open/${encodeURIComponent(filename)}/${encodeURIComponent(threadId)}`;

/**
 * Renders an aggregated entry as markdown. Date formatting is injected so
 * locale and settings remain reactive in the calling component.
 */
export const renderItem = (
	item: ThreadAggregationItem,
	formatDate: (item: ThreadAggregationItem) => string,
): string => {
	const formattedDate = formatDate(item);
	const link = createInternalLink(item.filename, item.threadId);

	return `## [${formattedDate}](${link} "${item.filename}")

${item.content}`;
};
