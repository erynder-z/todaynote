import { describe, expect, it } from "vitest";
import { dotOpacity, wordLevel } from "../heatmap.ts";

describe("wordLevel", () => {
	it("returns 0 for days without words", () => {
		expect(wordLevel(0, 100)).toBe(0);
	});

	it("scales against the max and caps at level 4", () => {
		expect(wordLevel(25, 100)).toBe(1);
		expect(wordLevel(50, 100)).toBe(2);
		expect(wordLevel(75, 100)).toBe(3);
		expect(wordLevel(100, 100)).toBe(4);
		expect(wordLevel(500, 100)).toBe(4);
	});
});

describe("dotOpacity", () => {
	it("grows with the note count and caps at 0.9", () => {
		expect(dotOpacity(1)).toBeCloseTo(0.35);
		expect(dotOpacity(2)).toBeCloseTo(0.5);
		expect(dotOpacity(4)).toBeCloseTo(0.8);
		expect(dotOpacity(5)).toBeCloseTo(0.9);
		expect(dotOpacity(10)).toBeCloseTo(0.9);
	});
});
