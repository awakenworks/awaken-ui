import { act, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { selectVisibleTasks, TaskTrayProvider, useTaskTray } from "../../index.js";

function Harness({ onRetry }: { onRetry: () => void }) {
  const tray = useTaskTray();
  return (
    <div>
      <button
        type="button"
        onClick={() => tray.startTask({ id: "job-1", label: "Publishing pack", originHref: "/runs/1" })}
      >
        Start
      </button>
      <button type="button" onClick={() => tray.succeedTask("job-1", "Published v2")}>
        Succeed
      </button>
      <button type="button" onClick={() => tray.failTask("job-1", "Rejected by policy")}>
        Fail
      </button>
      <button type="button" onClick={() => tray.markUncertain("job-1", "Lost connection", onRetry)}>
        Uncertain
      </button>
    </div>
  );
}

/**
 * Cause/Effect Decision Table for TaskTray:
 * - TT-1: Fast task (<2s) settling -> stays completely hidden (zero noise)
 * - TT-2: Running task >=2s -> visible & non-dismissible; >=10s -> shows honest reassurance
 * - TT-3: Slow task succeeding -> becomes dismissible and auto-dismisses after autoDismissMs
 * - TT-4: Failed task -> immediately visible with error detail and manual dismiss
 * - TT-5: Uncertain task -> stays visible with retry callback & source link (native or custom renderLink)
 * - TT-6: useTaskTray outside provider throws by default; optional=true returns safe no-op
 * - TT-7: Custom labels & timings respected cleanly
 */
describe("TaskTrayProvider + headless selectVisibleTasks", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("TT-2: purely filters fast running tasks and flags long waits", () => {
    const tasks = [{ id: "a", label: "Job", status: "running" as const, startedAt: 1_000 }];
    expect(selectVisibleTasks(tasks, 2_500)).toHaveLength(0);
    expect(selectVisibleTasks(tasks, 3_500)[0]?.showReassurance).toBe(false);
    expect(selectVisibleTasks(tasks, 3_500)[0]?.dismissible).toBe(false);
    expect(selectVisibleTasks(tasks, 12_000)[0]?.showReassurance).toBe(true);
  });

  it("TT-1: suppresses operations that succeed in under 2 seconds", () => {
    render(
      <TaskTrayProvider>
        <Harness onRetry={vi.fn()} />
      </TaskTrayProvider>,
    );

    act(() => {
      screen.getByRole("button", { name: "Start" }).click();
      vi.advanceTimersByTime(500);
      screen.getByRole("button", { name: "Succeed" }).click();
    });
    expect(screen.queryByText("Publishing pack")).not.toBeInTheDocument();
  });

  it("TT-2, TT-3 & TT-5: reveals >2s, reassures >10s, auto-dismisses succeeded, and preserves uncertain retry", () => {
    const onRetry = vi.fn();
    render(
      <TaskTrayProvider
        renderLink={({ href, className, children }) => (
          <a data-router-link="true" className={className} href={href}>{children}</a>
        )}
      >
        <Harness onRetry={onRetry} />
      </TaskTrayProvider>,
    );

    act(() => {
      screen.getByRole("button", { name: "Start" }).click();
    });
    expect(screen.queryByText("Publishing pack")).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2_100);
    });
    expect(screen.getByText("Publishing pack")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Dismiss task" })).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(8_500);
    });
    expect(screen.getByText(/will not be submitted twice/i)).toBeInTheDocument();

    act(() => {
      screen.getByRole("button", { name: "Uncertain" }).click();
    });
    expect(screen.getByText("Still confirming")).toBeInTheDocument();
    const sourceLink = screen.getByRole("link", { name: "Return to source" });
    expect(sourceLink).toHaveAttribute("data-router-link", "true");
    expect(sourceLink).toHaveAttribute("href", "/runs/1");

    act(() => {
      screen.getByRole("button", { name: "Retry original request" }).click();
    });
    expect(onRetry).toHaveBeenCalledTimes(1);

    // Succeeding a revealed task auto-dismisses after 6s
    act(() => {
      screen.getByRole("button", { name: "Succeed" }).click();
    });
    expect(screen.getByText("Published v2")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(6_100);
    });
    expect(screen.queryByText("Publishing pack")).not.toBeInTheDocument();
  });

  it("TT-4 & TT-7: surfaces failures immediately with custom labels and supports manual dismiss", () => {
    render(
      <TaskTrayProvider
        labels={{
          regionLabel: "后台任务",
          statuses: { failed: "失败" },
          dismissAction: "关闭提示",
        }}
      >
        <Harness onRetry={vi.fn()} />
      </TaskTrayProvider>,
    );

    act(() => {
      screen.getByRole("button", { name: "Start" }).click();
      screen.getByRole("button", { name: "Fail" }).click();
    });

    expect(screen.getByRole("region", { name: "后台任务" })).toBeInTheDocument();
    expect(screen.getByText("失败")).toBeInTheDocument();
    expect(screen.getByText("Rejected by policy")).toBeInTheDocument();

    act(() => {
      screen.getByRole("button", { name: "关闭提示" }).click();
    });
    expect(screen.queryByText("Publishing pack")).not.toBeInTheDocument();
  });

  it("TT-6: throws outside TaskTrayProvider unless optional=true", () => {
    expect(() => renderHook(() => useTaskTray())).toThrow(/TaskTrayProvider/);
    const { result } = renderHook(() => useTaskTray({ optional: true }));
    expect(result.current.tasks).toEqual([]);
    expect(() => result.current.startTask({ id: "x", label: "noop" })).not.toThrow();
  });

  it("TT-8: respects autoDismissMs=0, deduplicates restarted ids, ignores unknown ids, and cleans timers on unmount", () => {
    function MultiHarness() {
      const tray = useTaskTray();
      return (
        <div>
          <button type="button" onClick={() => tray.startTask({ id: "dup", label: "Run A" })}>Start A</button>
          <button type="button" onClick={() => tray.startTask({ id: "dup", label: "Run B" })}>Start B</button>
          <button type="button" onClick={() => tray.succeedTask("dup", "Kept")}>Succeed dup</button>
          <button type="button" onClick={() => tray.succeedTask("missing")}>Succeed missing</button>
        </div>
      );
    }

    const { unmount } = render(
      <TaskTrayProvider timings={{ revealDelayMs: 500, autoDismissMs: 0 }}>
        <MultiHarness />
      </TaskTrayProvider>,
    );

    act(() => {
      screen.getByRole("button", { name: "Start A" }).click();
      vi.advanceTimersByTime(600);
      screen.getByRole("button", { name: "Start B" }).click();
      vi.advanceTimersByTime(600);
      screen.getByRole("button", { name: "Succeed dup" }).click();
      screen.getByRole("button", { name: "Succeed missing" }).click();
    });
    expect(screen.queryByText("Run A")).not.toBeInTheDocument();
    expect(screen.getByText("Run B")).toBeInTheDocument();

    // With autoDismissMs=0, succeeded card stays visible even after 20s
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(screen.getByText("Run B")).toBeInTheDocument();
    unmount();
  });
});
