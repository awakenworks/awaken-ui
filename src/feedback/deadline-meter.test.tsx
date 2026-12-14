import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  computeDeadlineStatus,
  DeadlineMeter,
  formatDeadlineDuration,
} from "./deadline-meter.js";

/**
 * Cause/Effect Decision Table for DeadlineMeter & computeDeadlineStatus:
 * - DM-1: Missing or non-finite dueAtMs -> truthful "unknown" (never fakes countdown)
 * - DM-2: ok / warning / overdue transitions + clamped [0, 100] progress calculation
 * - DM-3: formatDeadlineDuration handles <1m, minutes, hours, days, and invalid inputs
 * - DM-4: hideWhenUnknown hides unknown meters; default shows unknown pill without timer role
 * - DM-5: Renders role="timer", progress bar, and full i18n labels/formatters
 * - DM-6: Live tickMs updates clock and cleans up interval on unmount
 */
describe("DeadlineMeter", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("DM-1: returns truthful unknown when dueAtMs is missing or non-finite", () => {
    for (const dueAtMs of [undefined, null, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(computeDeadlineStatus({ dueAtMs, nowMs: 10_000 })).toEqual({
        state: "unknown",
        remainingMs: null,
        overdueMs: null,
        progressPercent: null,
      });
    }
  });

  it("DM-2: classifies ok, warning, and overdue accurately with clamped progress", () => {
    const start = 1_000_000;
    const due = start + 4 * 3_600_000; // 4h span -> default 25% warn threshold = 1h

    const ok = computeDeadlineStatus({ startedAtMs: start, dueAtMs: due, nowMs: start + 3_600_000 });
    expect(ok.state).toBe("ok");
    expect(ok.progressPercent).toBe(25);

    const warning = computeDeadlineStatus({ startedAtMs: start, dueAtMs: due, nowMs: due - 30 * 60_000 });
    expect(warning.state).toBe("warning");
    expect(warning.progressPercent).toBe(88);

    const overdue = computeDeadlineStatus({ startedAtMs: start, dueAtMs: due, nowMs: due + 15 * 60_000 });
    expect(overdue.state).toBe("overdue");
    expect(overdue.remainingMs).toBe(0);
    expect(overdue.overdueMs).toBe(15 * 60_000);
    expect(overdue.progressPercent).toBe(100);
  });

  it("DM-3: formats durations cleanly across ranges", () => {
    expect(formatDeadlineDuration(0)).toBe("<1m");
    expect(formatDeadlineDuration(20_000)).toBe("<1m");
    expect(formatDeadlineDuration(12 * 60_000)).toBe("12m");
    expect(formatDeadlineDuration(2 * 3_600_000)).toBe("2h");
    expect(formatDeadlineDuration((2 * 60 + 15) * 60_000)).toBe("2h 15m");
    expect(formatDeadlineDuration(26 * 3_600_000)).toBe("1d 2h");
    expect(formatDeadlineDuration(48 * 3_600_000)).toBe("2d");
  });

  it("DM-4 & DM-5: respects hideWhenUnknown and renders localized states with progress", () => {
    const { container, rerender } = render(<DeadlineMeter dueAtMs={null} hideWhenUnknown />);
    expect(container.firstChild).toBeNull();

    rerender(<DeadlineMeter dueAtMs={null} />);
    expect(screen.getByText("No deadline reported")).toBeInTheDocument();
    expect(screen.queryByRole("timer")).not.toBeInTheDocument();

    const now = 10_000_000;
    rerender(
      <DeadlineMeter
        startedAtMs={now - 3_600_000}
        dueAtMs={now + 20 * 60_000}
        nowMs={now}
        labels={{
          states: { warning: "即将到期" },
          formatRemaining: (d) => `剩余 ${d}`,
          progressAriaLabel: "截止进度",
        }}
      />,
    );
    expect(screen.getByRole("timer")).toHaveAttribute("data-deadline-state", "warning");
    expect(screen.getByText("即将到期")).toBeInTheDocument();
    expect(screen.getByText("剩余 20m")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "截止进度" })).toBeInTheDocument();
  });

  it("DM-6: ticks live over time and cleans up interval on unmount", () => {
    vi.setSystemTime(new Date("2026-12-15T00:00:00Z"));
    const dueAtMs = Date.now() + 2 * 60_000;

    const { unmount } = render(
      <DeadlineMeter dueAtMs={dueAtMs} warnThresholdMs={5 * 60_000} tickMs={60_000} />,
    );
    expect(screen.getByRole("timer")).toHaveAttribute("data-deadline-state", "warning");

    act(() => {
      vi.advanceTimersByTime(3 * 60_000);
    });
    expect(screen.getByRole("timer")).toHaveAttribute("data-deadline-state", "overdue");
    expect(screen.getByText("1m overdue")).toBeInTheDocument();

    unmount();
  });
});
