import { useEffect, useRef } from "react";

export interface UseVisibilityIntervalOptions {
  /** Enable or suspend the polling interval. Defaults to `true`. */
  readonly enabled?: boolean | undefined;
  /** Pause ticks while `document.visibilityState === "hidden"`. Defaults to `true`. */
  readonly pauseWhenHidden?: boolean | undefined;
  /** Run one tick immediately when enabled and visible. Defaults to `false`. */
  readonly immediate?: boolean | undefined;
  /** Run one catch-up tick when the document becomes visible again. Defaults to `false`. */
  readonly runOnVisible?: boolean | undefined;
  /** Skip a scheduled tick while an earlier async tick is still in flight. Defaults to `true`. */
  readonly preventOverlap?: boolean | undefined;
  /** Optional observer for synchronous or rejected async tick errors. */
  readonly onError?: ((error: unknown) => void) | undefined;
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return (
    value !== null
    && (typeof value === "object" || typeof value === "function")
    && typeof (value as { then?: unknown }).then === "function"
  );
}

/**
 * Visibility-aware, overlap-safe interval hook for live consoles and telemetry
 * views. Automatically suspends background-tab polling, avoids overlapping async
 * requests, and cleans up timers cleanly on unmount or suspension.
 */
export function useVisibilityInterval(
  callback: () => void | Promise<void>,
  intervalMs: number | null,
  options?: UseVisibilityIntervalOptions,
): void {
  const enabled = options?.enabled ?? true;
  const pauseWhenHidden = options?.pauseWhenHidden ?? true;
  const immediate = options?.immediate ?? false;
  const runOnVisible = options?.runOnVisible ?? false;
  const preventOverlap = options?.preventOverlap ?? true;

  const callbackRef = useRef(callback);
  callbackRef.current = callback;
  const onErrorRef = useRef(options?.onError);
  onErrorRef.current = options?.onError;
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (!enabled || intervalMs === null || !Number.isFinite(intervalMs) || intervalMs <= 0) {
      return;
    }

    let cancelled = false;

    const isHidden = () =>
      pauseWhenHidden
      && typeof document !== "undefined"
      && document.visibilityState === "hidden";

    const runTick = () => {
      if (cancelled || isHidden()) return;
      if (preventOverlap && inFlightRef.current) return;
      inFlightRef.current = true;
      try {
        const result = callbackRef.current();
        if (isPromiseLike(result)) {
          result.then(
            () => {
              inFlightRef.current = false;
            },
            (error: unknown) => {
              inFlightRef.current = false;
              onErrorRef.current?.(error);
            },
          );
        } else {
          inFlightRef.current = false;
        }
      } catch (error) {
        inFlightRef.current = false;
        if (onErrorRef.current) {
          onErrorRef.current(error);
        } else {
          throw error;
        }
      }
    };

    if (immediate) {
      runTick();
    }

    const timer = globalThis.setInterval(runTick, intervalMs);

    const handleVisibilityChange = () => {
      if (cancelled) return;
      if (runOnVisible && !isHidden()) {
        runTick();
      }
    };

    if (typeof document !== "undefined" && (pauseWhenHidden || runOnVisible)) {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    return () => {
      cancelled = true;
      globalThis.clearInterval(timer);
      if (typeof document !== "undefined" && (pauseWhenHidden || runOnVisible)) {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
    };
  }, [enabled, immediate, intervalMs, pauseWhenHidden, preventOverlap, runOnVisible]);
}
