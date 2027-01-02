import type { ThreadAggregationItem } from "#lib/interfaces/notes.ts";
import type {
	DisplayPoint,
	TimelinePoint,
	TimelinePointsOptions,
} from "#lib/interfaces/ui.ts";
import { formatNoteDate, noteDateKey, parseNoteDate } from "#lib/utils/i18n.ts";

/** Content kinds in priority order; the first match becomes the icon. */
export const KIND_PRIORITY = [
	"image",
	"code",
	"task",
	"list",
	"quote",
	"table",
];

/** Detects content kinds in a markdown string via simple heuristics. */
export const detectKinds = (content: string): string[] => {
	const kinds: string[] = [];
	if (/!\[[^\]]*\]\(/.test(content)) kinds.push("image");
	if (/```/.test(content) || /`[^`\n]+`/.test(content)) kinds.push("code");
	if (/^\s*[-*+]\s+\[[ xX]\]/m.test(content)) kinds.push("task");
	else if (/^\s*(?:[-*+]|\d+[.)])\s+\S/m.test(content)) kinds.push("list");
	if (/^>\s?/m.test(content)) kinds.push("quote");
	if (/^\|.*\|\s*$/m.test(content)) kinds.push("table");
	return kinds;
};

/**
 * Computes one timeline point per entry, positioned proportionally to its
 * date (oldest left, newest right); even spacing when dates are missing
 * or identical.
 *
 * Locale and per-item date formatting are injected so reactive store reads
 * stay in the caller's tracking scope.
 */
export const computeTimelinePoints = (
	items: ThreadAggregationItem[],
	options: TimelinePointsOptions,
): TimelinePoint[] => {
	if (items.length === 0) return [];

	const times = items.map(
		(item) =>
			parseNoteDate(noteDateKey(item.created, item.filename))?.getTime() ??
			null,
	);
	const valid = times.filter((time): time is number => time !== null);
	const min = valid.length > 0 ? Math.min(...valid) : 0;
	const max = valid.length > 0 ? Math.max(...valid) : 0;

	return items.map((item, index) => {
		const time = times[index];
		const fraction =
			time !== null && max > min
				? (time - min) / (max - min)
				: items.length === 1
					? 0
					: (items.length - 1 - index) / (items.length - 1);
		const key = noteDateKey(item.created, item.filename);
		const kinds = detectKinds(item.content);

		return {
			index,
			left: fraction * 100,
			kind: KIND_PRIORITY.find((kind) => kinds.includes(kind)) ?? "text",
			dateLabel: /^\d{4}-\d{2}-\d{2}$/.test(key)
				? formatNoteDate(key, options.locale)
				: "",
			title: `${options.formatItemDate(item)} — ${item.filename}`,
		};
	});
};

/**
 * Groups points sharing a position (same `left`) into single display
 * points. The icon follows the active entry when the stack contains it.
 */
export const groupDisplayPoints = (
	points: TimelinePoint[],
	activeIndex: number,
	lastClickedIndex: number | null,
): DisplayPoint[] => {
	const groups = new Map<number, TimelinePoint[]>();
	for (const point of points) {
		const group = groups.get(point.left);
		if (group) group.push(point);
		else groups.set(point.left, [point]);
	}
	return [...groups.entries()].map(([left, group]) => {
		const preferred =
			lastClickedIndex !== null &&
			group.some((point) => point.index === lastClickedIndex)
				? lastClickedIndex
				: activeIndex;
		const active = group.find((point) => point.index === preferred) ?? group[0];
		return {
			left,
			indices: group.map((point) => point.index),
			kind: active.kind,
			dateLabel: group[0].dateLabel,
			title: group.map((point) => point.title).join("\n"),
		};
	});
};

/**
 * Returns the left offsets of the leftmost and rightmost display points;
 * the edges always get a date label.
 */
export const computeEdgeLefts = (
	displayPoints: DisplayPoint[],
): Set<number> => {
	let minLeft = Infinity;
	let maxLeft = -Infinity;
	for (const point of displayPoints) {
		if (point.left < minLeft) minLeft = point.left;
		if (point.left > maxLeft) maxLeft = point.left;
	}
	const edges = new Set<number>();
	for (const point of displayPoints) {
		if (point.left === minLeft || point.left === maxLeft) edges.add(point.left);
	}
	return edges;
};
