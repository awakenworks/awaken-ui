export type TaskTrayStatus = "running" | "succeeded" | "failed" | "uncertain";

export type TaskTrayEntry = {
  readonly id: string;
  readonly label: string;
  readonly status: TaskTrayStatus;
  readonly startedAt: number;
  readonly settledAt?: number | undefined;
  readonly detail?: string | undefined;
  /** Optional real progress percentage (0-100); omit when progress is indeterminate. */
  readonly progressPct?: number | undefined;
  readonly originHref?: string | undefined;
  readonly onLocate?: (() => void) | undefined;
  readonly onRetry?: (() => void) | undefined;
};

export type StartTaskInput = {
  readonly id: string;
  readonly label: string;
  readonly detail?: string | undefined;
  readonly progressPct?: number | undefined;
  readonly originHref?: string | undefined;
  readonly onLocate?: (() => void) | undefined;
};

export type UpdateTaskInput = {
  readonly label?: string | undefined;
  readonly detail?: string | undefined;
  readonly progressPct?: number | undefined;
  readonly originHref?: string | undefined;
  readonly onLocate?: (() => void) | undefined;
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
  readonly updateTask: (id: string, patch: UpdateTaskInput) => void;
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

/** Clamps a finite numeric progress percentage into [0, 100], returning undefined otherwise. */
export function clampTaskProgressPct(value: number | undefined): number | undefined {
  if (value === undefined || !Number.isFinite(value)) return undefined;
  return Math.max(0, Math.min(100, Math.round(value)));
}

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
