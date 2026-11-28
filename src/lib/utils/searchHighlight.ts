/**
 * Highlights matched character indices in a search-result excerpt.
 * Indices that are part of an exact (case-insensitive) occurrence of the
 * query get an "exact" mark, all other matched indices get a "fuzzy"
 * mark. The returned string is HTML-escaped and safe to render with
 * {@html ...}.
 */
export const highlight = (
	text: string,
	indices: number[],
	query: string,
): string => {
	if (!indices || indices.length === 0) {
		return text
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;");
	}

	const chars = Array.from(text);
	const queryChars = Array.from(query.trim());
	const exactIndices = new Set<number>();

	if (queryChars.length > 0) {
		const textLower = chars.map((c) => c.toLowerCase());
		const queryLower = queryChars.map((c) => c.toLowerCase());

		for (let i = 0; i <= textLower.length - queryLower.length; i++) {
			let match = true;
			for (let j = 0; j < queryLower.length; j++) {
				if (textLower[i + j] !== queryLower[j]) {
					match = false;
					break;
				}
			}
			if (match)
				for (let j = 0; j < queryLower.length; j++) {
					exactIndices.add(i + j);
				}
		}
	}

	const indexSet = new Set(indices);
	let result = "";
	let currentMark: "exact" | "fuzzy" | null = null;

	for (let i = 0; i < chars.length; i++) {
		const char = chars[i]
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;");

		let neededMark: "exact" | "fuzzy" | null = null;
		if (indexSet.has(i)) {
			neededMark = exactIndices.has(i) ? "exact" : "fuzzy";
		}

		if (neededMark !== currentMark) {
			if (currentMark) result += "</mark>";
			if (neededMark) result += `<mark class="${neededMark}">`;
			currentMark = neededMark;
		}
		result += char;
	}
	if (currentMark) result += "</mark>";

	return result;
};
