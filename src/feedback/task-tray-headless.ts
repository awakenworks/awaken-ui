import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_TASK_TRAY_TIMINGS,
  selectVisibleTasks,
  type StartTaskInput,
  type TaskTrayApi,
  type TaskTrayEntry,
  type TaskTrayStatus,
  type TaskTrayTimings,
  type TaskTrayVisibleEntry,
} from "./task-tray-pure.js";

export {
  DEFAULT_TASK_TRAY_TIMINGS,
  selectVisibleTasks,
  type StartTaskInput,
  type TaskTrayApi,
  type TaskTrayEntry,
  type TaskTrayStatus,
  type TaskTrayTimings,
  type TaskTrayVisibleEntry,
};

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
