import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useVisibilityInterval } from "./use-visibility-interval.js";

function setDocumentVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: state,
  });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("useVisibilityInterval", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setDocumentVisibility("visible");
  });

  afterEach(() => {
    vi.useRealTimers();
    setDocumentVisibility("visible");
  });

  it("ticks on schedule, pauses when hidden, and optionally runs on visible", () => {
    const tick = vi.fn();
    const { unmount } = renderHook(() =>
      useVisibilityInterval(tick, 1000, { runOnVisible: true }),
    );

    vi.advanceTimersByTime(2500);
    expect(tick).toHaveBeenCalledTimes(2);

    act(() => setDocumentVisibility("hidden"));
    vi.advanceTimersByTime(3000);
    expect(tick).toHaveBeenCalledTimes(2);

    act(() => setDocumentVisibility("visible"));
    expect(tick).toHaveBeenCalledTimes(3);

    unmount();
    vi.advanceTimersByTime(3000);
    expect(tick).toHaveBeenCalledTimes(3);
  });

  it("prevents overlapping async executions and surfaces errors through onError", async () => {
    let resolveFirst: (() => void) | undefined;
    let calls = 0;
    const onError = vi.fn();

    renderHook(() =>
      useVisibilityInterval(
        () => {
          calls += 1;
          if (calls === 1) {
            return new Promise<void>((resolve) => {
              resolveFirst = resolve;
            });
          }
          return Promise.reject(new Error("poll failed"));
        },
        500,
        { onError },
      ),
    );

    vi.advanceTimersByTime(500);
    expect(calls).toBe(1);

    // Still in flight -> next two intervals are skipped
    vi.advanceTimersByTime(1000);
    expect(calls).toBe(1);

    // Resolve first tick so the next scheduled interval runs and rejects
    await act(async () => {
      resolveFirst?.();
      await Promise.resolve();
    });

    await act(async () => {
      vi.advanceTimersByTime(500);
      await Promise.resolve();
    });
    expect(calls).toBe(2);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("respects enabled=false, immediate=true, and null intervals", () => {
    const tick = vi.fn();
    const { rerender } = renderHook(
      ({ enabled, ms }: { enabled: boolean; ms: number | null }) =>
        useVisibilityInterval(tick, ms, { enabled, immediate: true }),
      { initialProps: { enabled: false, ms: 500 as number | null } },
    );

    vi.advanceTimersByTime(2000);
    expect(tick).toHaveBeenCalledTimes(0);

    rerender({ enabled: true, ms: 500 });
    expect(tick).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(500);
    expect(tick).toHaveBeenCalledTimes(2);

    rerender({ enabled: true, ms: null });
    vi.advanceTimersByTime(2000);
    expect(tick).toHaveBeenCalledTimes(2);
  });
});
