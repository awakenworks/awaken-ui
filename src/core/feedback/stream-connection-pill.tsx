import type { HTMLAttributes } from "react";
import { StatusPill, type BadgeProps } from "../data/badge.js";
import { RefreshCw } from "../../icons/index.js";
import { cx } from "../../internal/cx.js";
import { Button } from "../primitives/button.js";
import { useUiLabels } from "../primitives/ui-labels.js";

export type StreamConnectionStatus =
  | "idle"
  | "connecting"
  | "live"
  | "reconnecting"
  | "degraded_polling"
  | "paused_hidden"
  | "offline"
  | "stopped";

export interface StreamConnectionLabels {
  readonly statuses?: Partial<Record<StreamConnectionStatus, string>> | undefined;
  readonly reconnectAction?: string | undefined;
  readonly formatAttempt?: ((attempt: number) => string) | undefined;
}

export type StreamConnectionPillProps = HTMLAttributes<HTMLDivElement> & {
  readonly status: StreamConnectionStatus;
  readonly attempt?: number | undefined;
  readonly onReconnect?: (() => void) | undefined;
  readonly labels?: StreamConnectionLabels | undefined;
  /** Hide completely when status is `"idle"` (no active streams watched). */
  readonly hideWhenIdle?: boolean | undefined;
};

const DEFAULT_STATUS_LABELS: Record<StreamConnectionStatus, string> = {
  idle: "Standby",
  connecting: "Connecting live updates…",
  live: "Live updates",
  reconnecting: "Reconnecting…",
  degraded_polling: "Polling fallback",
  paused_hidden: "Paused in background",
  offline: "Offline",
  stopped: "Live updates paused",
};

const STATUS_TONE: Record<StreamConnectionStatus, NonNullable<BadgeProps["tone"]>> = {
  idle: "neutral",
  connecting: "info",
  live: "success",
  reconnecting: "warning",
  degraded_polling: "warning",
  paused_hidden: "neutral",
  offline: "danger",
  stopped: "neutral",
};

/**
 * Honest live-transport indicator: exposes real SSE / reconnect / degraded-polling
 * state instead of silently hiding transport backoff behind a static UI.
 */
export function StreamConnectionPill({
  status,
  attempt,
  onReconnect,
  labels,
  hideWhenIdle = true,
  className,
  ...props
}: StreamConnectionPillProps) {
  const uiLabels = useUiLabels();
  if (hideWhenIdle && status === "idle") return null;

  const scLabels = uiLabels.streamConnection;
  const baseLabel = labels?.statuses?.[status] ?? scLabels?.statuses?.[status] ?? DEFAULT_STATUS_LABELS[status];
  const formatAttempt = labels?.formatAttempt ?? scLabels?.formatAttempt;
  const attemptSuffix = status === "reconnecting" && attempt && attempt > 1
    ? ` (${formatAttempt ? formatAttempt(attempt) : `#${attempt}`})`
    : "";
  const canReconnect = Boolean(
    onReconnect && (status === "reconnecting" || status === "degraded_polling" || status === "offline" || status === "stopped"),
  );

  return (
    <div
      {...props}
      role="status"
      aria-live="polite"
      className={cx("ui-stream-pill", className)}
      data-stream-status={status}
    >
      <StatusPill tone={STATUS_TONE[status]}>{baseLabel}{attemptSuffix}</StatusPill>
      {canReconnect ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          icon={<RefreshCw aria-hidden="true" />}
          onClick={onReconnect}
        >
          {labels?.reconnectAction ?? scLabels?.reconnectAction ?? uiLabels.retry ?? "Reconnect"}
        </Button>
      ) : null}
    </div>
  );
}
