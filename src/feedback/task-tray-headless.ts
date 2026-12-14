import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type TaskTrayStatus = "running" | "succeeded" | "failed" | "uncertain";

export type TaskTrayEntry = {
  readonly id: string;
  readonly label: string;
  readonly status: TaskTrayStatus;
  readonly startedAt: number;
  readonly settledAt?: number | undefined;
  readonly detail?: string | undefined;
  readonly originHref?: string | undefined;
  readonly onRetry?: (() => void) | undefined;
};

export type StartTaskInput = {
  readonly id: string;
  readonly label: string;
  readonly originHref?: string | undefined;
};

export type TaskTrayTimings = {
  /** Delay before revealing a running task (default: 2000ms). */
  readonly revealDelayMs?: number;
  /** Delay before showing honest long-wait reassurance (default: 10000ms). */
  readonly reassuranceDelayMs?: number;
  /** Auto-dismiss window for completed tasks (default: 6000ms; 0 disables). */
  readonly autoDismissMs?: number;
};

export type TaskTrayVisibleEntry = TaskTrayEntry & {
  readonly elapsedMs: number;
  readonly showReassurance: boolean;
  readonly dismissible: boolean;
};

export type TaskTrayApi = {
  readonly tasks: readonly TaskTrayEntry[];
  readonly visibleTasks: readonly TaskTrayVisibleEntry[];
  readonly startTask: (input: StartTaskInput) => void;
  readonly succeedTask: (id: string, detail?: string) => void;
  readonly failTask: (id: string, detail?: string) => void;
  readonly markUncertain: (id: string, detail?: string, onRetry?: () => void) => void;
  readonly dismissTask: (id: string) => void;
};

export const DEFAULT_TASK_TRAY_TIMINGS: Required<TaskTrayTimings> = {
  revealDelayMs: 2_000,
  reassuranceDelayMs: 10_000,
  autoDismissMs: 6_000,
};

/**
 * Pure headless projection computing which tasks are visible at `now` and
 * whether long-wait reassurance applies (never fabricating fake progress).
 */
export function selectVisibleTasks(
  tasks: readonly TaskTrayEntry[],
  now: number,
  timings: Required<TaskTrayTimings> = DEFAULT_TASK_TRAY_TIMINGS,
): readonly TaskTrayVisibleEntry[] {
  const result: TaskTrayVisibleEntry[] = [];
  for (const task of tasks) {
    const elapsedMs = Math.max(0, now - task.startedAt);
    if (task.status === "running" && elapsedMs < timings.revealDelayMs) {
      continue;
    }
    result.push({
      ...task,
      elapsedMs,
      showReassurance: task.status === "running" && elapsedMs >= timings.reassuranceDelayMs,
      dismissible: task.status !== "running",
    });
  }
  return result;
}

/**
 * Headless controller hook for the 2-second delayed cross-page TaskTray:
 * - Suppresses UI for fast operations (< revealDelayMs)
 * - Surfaces running operations after revealDelayMs
 * - Marks long-running operations for honest reassurance after reassuranceDelayMs
 * - Auto-dismisses succeeded operations after autoDismissMs
 * - Retains failed and uncertain outcomes until explicitly dismissed
 */
export function useTaskTrayController(timings?: TaskTrayTimings): TaskTrayApi {
  const revealDelayMs = timings?.revealDelayMs ?? DEFAULT_TASK_TRAY_TIMINGS.revealDelayMs;
  const reassuranceDelayMs = timings?.reassuranceDelayMs ?? DEFAULT_TASK_TRAY_TIMINGS.reassuranceDelayMs;
  const autoDismissMs = timings?.autoDismissMs ?? DEFAULT_TASK_TRAY_TIMINGS.autoDismissMs;

  const [tasks, setTasks] = useState<readonly TaskTrayEntry[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const clearTimer = useCallback((id: string) => {
    const existing = timers.current.get(id);
    if (existing !== undefined) {
      globalThis.clearTimeout(existing);
      timers.current.delete(id);
    }
  }, []);

  const dismissTask = useCallback(
    (id: string) => {
      clearTimer(id);
      setTasks((current) => current.filter((task) => task.id !== id));
    },
    [clearTimer],
  );

  const startTask = useCallback(
    (input: StartTaskInput) => {
      clearTimer(input.id);
      const startedAt = Date.now();
      setNow(startedAt);
      setTasks((current) => [
        ...current.filter((task) => task.id !== input.id),
        {
          id: input.id,
          label: input.label,
          status: "running",
          startedAt,
          originHref: input.originHref,
        },
      ]);
    },
    [clearTimer],
  );

  const succeedTask = useCallback(
    (id: string, detail?: string) => {
      const settledAt = Date.now();
      setNow(settledAt);
      setTasks((current) => {
        const target = current.find((task) => task.id === id);
        if (!target) return current;
        if (settledAt - target.startedAt < revealDelayMs) {
          return current.filter((task) => task.id !== id);
        }
        return current.map((task) =>
          task.id === id ? { ...task, status: "succeeded", detail, settledAt } : task,
        );
      });
      clearTimer(id);
      if (autoDismissMs > 0) {
        const timer = globalThis.setTimeout(() => dismissTask(id), autoDismissMs);
        timers.current.set(id, timer);
      }
    },
    [autoDismissMs, clearTimer, dismissTask, revealDelayMs],
  );

  const failTask = useCallback(
    (id: string, detail?: string) => {
      clearTimer(id);
      const settledAt = Date.now();
      setNow(settledAt);
      setTasks((current) =>
        current.map((task) =>
          task.id === id ? { ...task, status: "failed", detail, settledAt } : task,
        ),
      );
    },
    [clearTimer],
  );

  const markUncertain = useCallback(
    (id: string, detail?: string, onRetry?: () => void) => {
      clearTimer(id);
      const settledAt = Date.now();
      setNow(settledAt);
      setTasks((current) =>
        current.map((task) =>
          task.id === id
            ? { ...task, status: "uncertain", detail, onRetry, settledAt }
            : task,
        ),
      );
    },
    [clearTimer],
  );

  const hasRunning = tasks.some((task) => task.status === "running");
  useEffect(() => {
    if (!hasRunning) return;
    const interval = globalThis.setInterval(() => setNow(Date.now()), 500);
    return () => globalThis.clearInterval(interval);
  }, [hasRunning]);

  useEffect(() => {
    const active = timers.current;
    return () => {
      for (const timer of active.values()) globalThis.clearTimeout(timer);
      active.clear();
    };
  }, []);

  const visibleTasks = useMemo(
    () => selectVisibleTasks(tasks, now, { revealDelayMs, reassuranceDelayMs, autoDismissMs }),
    [autoDismissMs, now, reassuranceDelayMs, revealDelayMs, tasks],
  );

  return useMemo(
    () => ({
      tasks,
      visibleTasks,
      startTask,
      succeedTask,
      failTask,
      markUncertain,
      dismissTask,
    }),
    [dismissTask, failTask, markUncertain, startTask, succeedTask, tasks, visibleTasks],
  );
}
