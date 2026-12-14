import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LiveActivityGlyph, TruthfulMetric } from "./truthful-status.js";

/**
 * Cause/Effect Decision Table for LiveActivityGlyph & TruthfulMetric:
 * - TS-1: Active healthy lease pulses; stalled lease switches to static warning; inactive hides
 * - TS-2: Loading renders muted dash with aria-busy; null/undefined/error never fabricates 0
 * - TS-3: Numeric 0 renders honestly as "0" (distinct from missing/unknown)
 */
describe("LiveActivityGlyph & TruthfulMetric", () => {
  it("TS-1: reflects active, stalled, and inactive lease states honestly", () => {
    const { rerender, container } = render(<LiveActivityGlyph active={false} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<LiveActivityGlyph active />);
    expect(screen.getByRole("img", { name: "Active execution" })).toHaveClass("ui-live-glyph--active");

    rerender(<LiveActivityGlyph active stalled labels={{ stalled: "Lease expired" }} />);
    expect(screen.getByRole("img", { name: "Lease expired" })).toHaveClass("ui-live-glyph--stalled");
  });

  it("TS-2 & TS-3: distinguishes loading, unknown/error, and true zero values", () => {
    const { rerender } = render(<TruthfulMetric value={null} loading />);
    expect(screen.getByText("—")).toHaveAttribute("aria-busy", "true");

    rerender(<TruthfulMetric value={undefined} unknownLabel="Unavailable" />);
    expect(screen.getByText("Unavailable")).toBeInTheDocument();

    rerender(<TruthfulMetric value={42} error />);
    expect(screen.getByText("Not yet reported")).toBeInTheDocument();

    rerender(<TruthfulMetric value={0} unit="ms" />);
    expect(screen.getByText("0 ms")).toBeInTheDocument();
  });
});
