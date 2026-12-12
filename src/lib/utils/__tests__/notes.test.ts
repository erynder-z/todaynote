// Import vitest utilities first
import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock @tauri-apps/api/core before any other imports that might use it
const { mockInvoke } = vi.hoisted(() => ({
	mockInvoke: vi.fn(),
}));

vi.mock("@tauri-apps/api/core", () => ({
	invoke: mockInvoke,
}));

import type { SearchResult } from "#lib/interfaces/notes.ts";
import { notesService } from "../notes";

const makeResult = (filename: string, score = 0): SearchResult => ({
	filename,
	formattedName: filename,
	created: null,
	excerpt: `excerpt of ${filename}`,
	lineNumber: 1,
	score,
	indices: [],
});

describe("notesService.searchNotesByTags", () => {
	beforeEach(() => {
		mockInvoke.mockReset();
	});

	it("falls back to a plain note search when no tags are given", async () => {
		const notes = [makeResult("2024-01-15_a.md")];
		mockInvoke.mockResolvedValue(notes);

		const result = await notesService.searchNotesByTags([], "cocoa", true);

		expect(mockInvoke).toHaveBeenCalledTimes(1);
		expect(mockInvoke).toHaveBeenCalledWith("search_notes", {
			query: "cocoa",
			isFuzzy: true,
		});
		expect(result).toEqual(notes);
	});

	it("intersects the per-tag results (AND semantics)", async () => {
		const tagA = [makeResult("2024-01-15_a.md"), makeResult("2024-01-10_b.md")];
		const tagB = [
			makeResult("2024-01-10_b.md", 42),
			makeResult("2024-01-05_c.md"),
		];
		mockInvoke.mockImplementation((cmd: string, args: { tag: string }) => {
			if (cmd !== "search_notes_by_tag") return Promise.resolve([]);
			return Promise.resolve(args.tag === "a" ? tagA : tagB);
		});

		const result = await notesService.searchNotesByTags(
			["a", "b"],
			"rust",
			false,
		);

		expect(mockInvoke).toHaveBeenCalledTimes(2);
		expect(mockInvoke).toHaveBeenCalledWith("search_notes_by_tag", {
			tag: "a",
			query: "rust",
			isFuzzy: false,
		});
		expect(mockInvoke).toHaveBeenCalledWith("search_notes_by_tag", {
			tag: "b",
			query: "rust",
			isFuzzy: false,
		});
		expect(result.map((r) => r.filename)).toEqual(["2024-01-10_b.md"]);
	});

	it("returns an empty array when the tags do not overlap", async () => {
		mockInvoke.mockImplementation((_cmd: string, args: { tag: string }) =>
			Promise.resolve([
				makeResult(`2024-01-0${args.tag === "a" ? 1 : 2}_x.md`),
			]),
		);

		const result = await notesService.searchNotesByTags(["a", "b"], "", false);

		expect(result).toEqual([]);
	});
});
