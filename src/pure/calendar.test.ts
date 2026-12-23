import { describe, expect, it } from "vitest";
import {
  addDaysIso,
  addMonthsYearMonth,
  buildMonthGrid,
  formatDisplayDate,
  formatMonthHeading,
  getWeekdayLabels,
  isDateInRange,
  isDateOutOfBounds,
  parseIsoDate,
} from "./calendar.js";

describe("pure calendar helpers", () => {
  it("parses strict ISO dates, steps days/months, and builds 42-cell grids", () => {
    expect(parseIsoDate("2026-02-28")).toEqual({ year: 2026, month: 2, day: 28 });
    expect(parseIsoDate("2026-02-30")).toBeNull();
    expect(addDaysIso("2026-02-28", 1)).toBe("2026-03-01");
    expect(addMonthsYearMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(addMonthsYearMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });

    const grid = buildMonthGrid(2026, 12, 1);
    expect(grid).toHaveLength(42);
    expect(grid.filter((c) => c.inCurrentMonth)).toHaveLength(31);

    expect(isDateOutOfBounds("2026-12-01", "2026-12-05", "2026-12-20")).toBe(true);
    expect(isDateInRange("2026-12-10", { start: "2026-12-05", end: "2026-12-20" })).toBe(true);
    expect(getWeekdayLabels("en", 1)).toHaveLength(7);
    expect(formatMonthHeading(2026, 12, "en")).toContain("2026");
    expect(formatDisplayDate("2026-12-23", "en")).toContain("2026");
  });
});
