import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EventReplayScrubber } from "./event-replay.js";

const sampleSteps = [
  { id: "s1", label: "Queued work", group: "Progress", timestamp: "10:00:01", detail: "Assigned to executor" },
  { id: "s2", label: "Called invoice API", group: "Tool call", timestamp: "10:00:03", detail: "200 OK" },
  { id: "s3", label: "Settled output", group: "Write-back", timestamp: "10:00:05", detail: "Stored receipt" },
];

/**
 * Cause/Effect Decision Table for EventReplayScrubber:
 * - ER-1: Empty steps renders nothing; populated steps default to final step with Read-only badge
 * - ER-2: Step back/forward, slider seek, and reset navigate deterministically
 * - ER-3: Play restarts from step 0 when at end, advances on interval, and auto-pauses at final step
 */
describe("EventReplayScrubber", () => {
  it("ER-1 & ER-2: renders read-only replay and supports stepping, slider seek, and reset", () => {
    const { rerender, container } = render(<EventReplayScrubber steps={[]} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<EventReplayScrubber steps={sampleSteps} />);
    expect(screen.getByText("Read-only")).toBeInTheDocument();
    expect(screen.getByText("3 / 3")).toBeInTheDocument();
    expect(screen.getByText("Settled output")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Previous step" }));
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
    expect(screen.getByText("Called invoice API")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("slider", { name: "Timeline step" }), { target: { value: "0" } });
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
    expect(screen.getByText("Queued work")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    expect(screen.getByText("2 / 3")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Restart replay" }));
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
  });

  it("ER-3: auto-plays from start when at final step and auto-pauses on completion", () => {
    vi.useFakeTimers();
    render(<EventReplayScrubber steps={sampleSteps} intervalMs={500} />);

    expect(screen.getByText("3 / 3")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Play replay" }));
    expect(screen.getByText("1 / 3")).toBeInTheDocument();

    act(() => { vi.advanceTimersByTime(500); });
    expect(screen.getByText("2 / 3")).toBeInTheDocument();

    act(() => { vi.advanceTimersByTime(500); });
    expect(screen.getByText("3 / 3")).toBeInTheDocument();

    act(() => { vi.advanceTimersByTime(500); });
    expect(screen.getByRole("button", { name: "Play replay" })).toBeInTheDocument();
    vi.useRealTimers();
  });
});
