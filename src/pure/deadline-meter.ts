export type DeadlineState = "unknown" | "ok" | "warning" | "overdue";

export interface ComputeDeadlineOptions {
  /** Authoritative epoch timestamp (ms) when the deadline expires. Missing -> `"unknown"`. */
  readonly dueAtMs?: number | null | undefined;
  /** Optional start epoch timestamp (ms) used to calculate elapsed progress percentage. */
  readonly startedAtMs?: number | null | undefined;
  /** Current epoch timestamp (ms), defaults to `Date.now()`. */
  readonly nowMs?: number | undefined;
  /** Remaining duration (ms) at or below which status enters `"warning"`. */
  readonly warnThresholdMs?: number | undefined;
}

export interface DeadlineStatus {
  readonly state: DeadlineState;
  /** Positive milliseconds remaining before dueAtMs, `0` when overdue, `null` when unknown. */
  readonly remainingMs: number | null;
  /** Positive milliseconds past dueAtMs when overdue, `0` otherwise, `null` when unknown. */
  readonly overdueMs: number | null;
  /** Elapsed percentage in `[0, 100]` when `startedAtMs < dueAtMs`, otherwise `null`. */
  readonly progressPercent: number | null;
}

const DEFAULT_WARN_THRESHOLD_MS = 30 * 60 * 1_000;

/**
 * Truthful, domain-neutral deadline urgency calculation.
 * Never fabricates a countdown when `dueAtMs` is absent or non-finite.
 */
export function computeDeadlineStatus({
  dueAtMs,
  startedAtMs,
  nowMs = Date.now(),
  warnThresholdMs,
}: ComputeDeadlineOptions): DeadlineStatus {
  if (typeof dueAtMs !== "number" || !Number.isFinite(dueAtMs) || !Number.isFinite(nowMs)) {
    return { state: "unknown", remainingMs: null, overdueMs: null, progressPercent: null };
  }

  const delta = dueAtMs - nowMs;
  const hasSpan =
    typeof startedAtMs === "number"
    && Number.isFinite(startedAtMs)
    && dueAtMs > startedAtMs;
  const totalSpan = hasSpan ? dueAtMs - startedAtMs : null;
  const effectiveWarnMs =
    typeof warnThresholdMs === "number" && Number.isFinite(warnThresholdMs) && warnThresholdMs >= 0
      ? warnThresholdMs
      : totalSpan !== null
        ? Math.round(totalSpan * 0.25)
        : DEFAULT_WARN_THRESHOLD_MS;

  const progressPercent = totalSpan !== null
    ? Math.max(0, Math.min(100, Math.round(((nowMs - startedAtMs!) / totalSpan) * 100)))
    : null;

  if (delta <= 0) {
    return {
      state: "overdue",
      remainingMs: 0,
      overdueMs: Math.abs(delta),
      progressPercent: progressPercent ?? 100,
    };
  }

  return {
    state: delta <= effectiveWarnMs ? "warning" : "ok",
    remainingMs: delta,
    overdueMs: 0,
    progressPercent,
  };
}

/** Compact neutral duration formatter (e.g. "2h 15m", "12m", "<1m"). */
export function formatDeadlineDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "<1m";
  const totalMinutes = Math.floor(ms / 60_000);
  if (totalMinutes < 1) return "<1m";
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  return `${minutes}m`;
}
