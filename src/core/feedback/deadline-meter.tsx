import { useEffect, useState, type HTMLAttributes } from "react";
import { StatusPill, type BadgeProps } from "../data/badge.js";
import { cx } from "../../internal/cx.js";
import { useUiLabels } from "../primitives/ui-labels.js";
import {
  computeDeadlineStatus,
  formatDeadlineDuration,
  type DeadlineState,
} from "../../pure/deadline-meter.js";

export type {
  ComputeDeadlineOptions,
  DeadlineState,
  DeadlineStatus,
} from "../../pure/deadline-meter.js";
export { computeDeadlineStatus, formatDeadlineDuration } from "../../pure/deadline-meter.js";

export interface DeadlineMeterLabels {
  readonly states?: Partial<Record<DeadlineState, string>> | undefined;
  readonly formatRemaining?: ((formattedDuration: string, remainingMs: number) => string) | undefined;
  readonly formatOverdue?: ((formattedDuration: string, overdueMs: number) => string) | undefined;
  readonly progressAriaLabel?: string | undefined;
}

export type DeadlineMeterProps = HTMLAttributes<HTMLDivElement> & {
  /** Authoritative epoch timestamp (ms). Absent -> truthful unknown state (or hidden). */
  readonly dueAtMs?: number | null | undefined;
  readonly startedAtMs?: number | null | undefined;
  readonly warnThresholdMs?: number | undefined;
  /** Optional static clock override (ms) for deterministic rendering/tests. */
  readonly nowMs?: number | undefined;
  /** Optional live refresh cadence (ms); set `0` to disable polling ticks. Default: 30_000. */
  readonly tickMs?: number | undefined;
  /** Hide completely when `dueAtMs` is absent instead of showing an unknown pill. */
  readonly hideWhenUnknown?: boolean | undefined;
  readonly labels?: DeadlineMeterLabels | undefined;
};

const STATE_TONE: Record<DeadlineState, NonNullable<BadgeProps["tone"]>> = {
  unknown: "neutral",
  ok: "success",
  warning: "warning",
  overdue: "danger",
};

const DEFAULT_STATE_LABELS: Record<DeadlineState, string> = {
  unknown: "No deadline reported",
  ok: "On track",
  warning: "Due soon",
  overdue: "Overdue",
};

/**
 * Domain-neutral, truthful deadline urgency meter:
 * - Renders `ok` / `warning` / `overdue` only from an authoritative `dueAtMs`.
 * - Never fabricates a countdown when `dueAtMs` is missing.
 */
export function DeadlineMeter({
  dueAtMs,
  startedAtMs,
  warnThresholdMs,
  nowMs,
  tickMs = 30_000,
  hideWhenUnknown = false,
  labels,
  className,
  ...props
}: DeadlineMeterProps) {
  const uiLabels = useUiLabels();
  const [clockMs, setClockMs] = useState<number>(() => nowMs ?? Date.now());

  useEffect(() => {
    if (nowMs !== undefined || tickMs <= 0 || typeof dueAtMs !== "number" || !Number.isFinite(dueAtMs)) {
      return;
    }
    const timer = window.setInterval(() => setClockMs(Date.now()), tickMs);
    return () => window.clearInterval(timer);
  }, [nowMs, tickMs, dueAtMs]);

  const effectiveNow = nowMs ?? clockMs;
  const status = computeDeadlineStatus({
    dueAtMs,
    startedAtMs,
    nowMs: effectiveNow,
    warnThresholdMs,
  });

  if (hideWhenUnknown && status.state === "unknown") return null;

  const dmLabels = uiLabels.deadlineMeter;
  const stateText = labels?.states?.[status.state] ?? dmLabels?.states?.[status.state] ?? DEFAULT_STATE_LABELS[status.state];
  const formatOverdue = labels?.formatOverdue ?? dmLabels?.formatOverdue;
  const formatRemaining = labels?.formatRemaining ?? dmLabels?.formatRemaining;
  const detailText =
    status.state === "overdue" && status.overdueMs !== null
      ? (formatOverdue
          ? formatOverdue(formatDeadlineDuration(status.overdueMs), status.overdueMs)
          : `${formatDeadlineDuration(status.overdueMs)} overdue`)
      : status.remainingMs !== null
        ? (formatRemaining
            ? formatRemaining(formatDeadlineDuration(status.remainingMs), status.remainingMs)
            : `${formatDeadlineDuration(status.remainingMs)} remaining`)
        : null;

  return (
    <div
      {...props}
      className={cx("ui-deadline-meter", className)}
      data-deadline-state={status.state}
      role={status.state === "unknown" ? undefined : "timer"}
      aria-live={status.state === "overdue" ? "polite" : "off"}
    >
      <div className="ui-deadline-meter__row">
        <StatusPill tone={STATE_TONE[status.state]}>{stateText}</StatusPill>
        {detailText ? <span className="ui-deadline-meter__detail">{detailText}</span> : null}
      </div>
      {status.progressPercent !== null ? (
        <progress
          className="ui-deadline-meter__bar"
          max={100}
          value={status.progressPercent}
          aria-label={labels?.progressAriaLabel ?? dmLabels?.progressAriaLabel ?? stateText}
        />
      ) : null}
    </div>
  );
}
