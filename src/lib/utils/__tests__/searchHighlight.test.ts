import { describe, expect, it } from "vitest";

import { highlight } from "../searchHighlight.ts";

describe("highlight", () => {
	it("escapes HTML when there are no indices", () => {
		expect(highlight("<b>bold</b> & more", [], "x")).toBe(
			"&lt;b&gt;bold&lt;/b&gt; &amp; more",
		);
	});

	it("marks exact query matches as exact", () => {
		expect(highlight("hello world", [0, 1, 2, 3, 4], "hello")).toBe(
			'<mark class="exact">hello</mark> world',
		);
	});

	it("marks non-exact indices as fuzzy", () => {
		expect(highlight("hello world", [6, 7], "hello")).toBe(
			'hello <mark class="fuzzy">wo</mark>rld',
		);
	});

	it("matches the query case-insensitively for exact marks", () => {
		expect(highlight("Hello", [0, 1, 2, 3, 4], "hello")).toBe(
			'<mark class="exact">Hello</mark>',
		);
	});

	it("treats all indices as fuzzy when the query is empty", () => {
		expect(highlight("abc", [1], "")).toBe('a<mark class="fuzzy">b</mark>c');
	});

	it("escapes HTML inside marked ranges", () => {
		expect(highlight("<a>", [0, 1, 2], "<a>")).toBe(
			'<mark class="exact">&lt;a&gt;</mark>',
		);
	});
});
