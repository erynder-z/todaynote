import { describe, expect, it } from "vitest";
import { buildYearColumns, buildYearMonths } from "../calendar.ts";

describe("buildYearColumns", () => {
	it("starts on the Monday of the week containing Jan 1", () => {
		const cols = buildYearColumns(2024, new Date(2024, 11, 31), "en");
		// 2024-01-01 was a Monday
		expect(cols[0].days[0].date).toBe("2024-01-01");
		expect(cols[0].days[0].outside).toBe(false);
	});

	it("backs up into the previous year when Jan 1 is not a Monday", () => {
		const cols = buildYearColumns(2023, new Date(2023, 11, 31), "en");
		// 2023-01-01 was a Sunday, so the first column starts on 2022-12-26
		expect(cols[0].days[0].date).toBe("2022-12-26");
		expect(cols[0].days[0].outside).toBe(true);
		const jan1 = cols
			.flatMap((c) => c.days)
			.find((d) => d.date === "2023-01-01");
		expect(jan1?.outside).toBe(false);
	});

	it("covers every day of the year exactly once", () => {
		const cols = buildYearColumns(2024, new Date(2024, 11, 31), "en");
		const days = cols.flatMap((c) => c.days).filter((d) => !d.outside);
		const dates = days.map((d) => d.date);
		expect(new Set(dates).size).toBe(dates.length);
		expect(dates).toContain("2024-01-01");
		expect(dates).toContain("2024-12-31");
		expect(dates.length).toBe(366); // 2024 is a leap year
	});

	it("marks days after today as future", () => {
		const today = new Date(2024, 5, 15); // 2024-06-15
		const cols = buildYearColumns(2024, today, "en");
		const futureByDate = new Map(
			cols.flatMap((c) => c.days).map((d) => [d.date, d.future]),
		);
		expect(futureByDate.get("2024-06-15")).toBe(false);
		expect(futureByDate.get("2024-06-16")).toBe(true);
	});

	it("labels the first column of each month", () => {
		const cols = buildYearColumns(2024, new Date(2024, 11, 31), "en");
		const labels = cols.map((c) => c.label);
		expect(labels.filter((l) => l !== "").length).toBe(12);
		expect(labels[0]).not.toBe(""); // January
	});
});

describe("buildYearMonths", () => {
	it("returns twelve labeled month blocks", () => {
		const months = buildYearMonths(2024, new Date(2024, 11, 31), "en");
		expect(months.length).toBe(12);
		expect(months[0].label).toBe("January");
		expect(months[11].label).toBe("December");
	});

	it("pads every month to whole Monday-aligned weeks", () => {
		const months = buildYearMonths(2024, new Date(2024, 11, 31), "en");
		for (const month of months) {
			expect(month.days.length % 7).toBe(0);
			// 2024-01-01 was a Monday, so January needs no leading padding
			const first = month.days[0];
			const firstDate = new Date(`${first.date}T00:00:00`);
			expect((firstDate.getDay() + 6) % 7).toBe(0); // Monday
		}
	});

	it("covers every day of the year exactly once", () => {
		const months = buildYearMonths(2024, new Date(2024, 11, 31), "en");
		const days = months.flatMap((m) => m.days).filter((d) => !d.outside);
		const dates = days.map((d) => d.date);
		expect(new Set(dates).size).toBe(dates.length);
		expect(dates).toContain("2024-01-01");
		expect(dates).toContain("2024-12-31");
		expect(dates.length).toBe(366); // 2024 is a leap year
	});

	it("marks padding days of adjacent months as outside", () => {
		// 2023-01-01 was a Sunday, so January 2023 starts with six
		// December 2022 padding days.
		const months = buildYearMonths(2023, new Date(2023, 11, 31), "en");
		const january = months[0];
		expect(january.days[0].date).toBe("2022-12-26");
		expect(january.days[0].outside).toBe(true);
		const jan1 = january.days.find((d) => d.date === "2023-01-01");
		expect(jan1?.outside).toBe(false);
		// Days after the 31st belong to February and are outside.
		const tail = january.days.slice(-7);
		expect(tail.some((d) => d.outside)).toBe(true);
	});

	it("marks days after today as future", () => {
		const today = new Date(2024, 5, 15); // 2024-06-15
		const months = buildYearMonths(2024, today, "en");
		const futureByDate = new Map(
			months.flatMap((m) => m.days).map((d) => [d.date, d.future]),
		);
		expect(futureByDate.get("2024-06-15")).toBe(false);
		expect(futureByDate.get("2024-06-16")).toBe(true);
	});
});
