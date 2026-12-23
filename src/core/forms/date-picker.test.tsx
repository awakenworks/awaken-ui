import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { DatePicker, DateRangePicker, type DateRangeValue } from "./date-picker.js";

describe("DatePicker & DateRangePicker", () => {
  it("selects an ISO date via calendar dialog, respects min/max bounds, and clears", async () => {
    function Demo() {
      const [val, setVal] = useState<string | null>("2026-12-10");
      return (
        <DatePicker
          label="Release date"
          value={val}
          onValueChange={setVal}
          min="2026-12-05"
          max="2026-12-25"
          locale="en"
          clearable
        />
      );
    }

    render(<Demo />);
    fireEvent.click(screen.getByRole("button", { name: "Release date" }));
    expect(await screen.findByRole("grid")).toBeVisible();
    expect(screen.getByRole("button", { name: "Dec 1, 2026" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Dec 15, 2026" }));
    expect(screen.getByRole("button", { name: "Release date" })).toHaveTextContent("Dec 15, 2026");

    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByRole("button", { name: "Release date" })).toHaveTextContent("Select date…");
  });

  it("selects a date range and supports presets", async () => {
    function RangeDemo() {
      const [range, setRange] = useState<DateRangeValue>({ start: null, end: null });
      return (
        <DateRangePicker
          label="Billing window"
          value={range}
          onValueChange={setRange}
          locale="en"
          presets={[{ label: "Dec 1-15", value: { start: "2026-12-01", end: "2026-12-15" } }]}
        />
      );
    }

    render(<RangeDemo />);
    fireEvent.click(screen.getByRole("button", { name: "Billing window" }));
    fireEvent.click(await screen.findByRole("button", { name: "Dec 1-15" }));
    expect(screen.getByRole("button", { name: "Billing window" })).toHaveTextContent(
      "Dec 1, 2026 – Dec 15, 2026",
    );
  });
});
