import type { HTMLAttributes, ReactNode } from "react";
import { StatusPill, type BadgeProps } from "../core/data/badge.js";
import { CirclePause, LockKeyhole } from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { Button } from "../core/primitives/button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import { InlineConfirmButton } from "../glassbox/inline-confirm-button.js";

export type PersonalRuleMode = "suggest" | "confirm_first" | "handle" | "timeout_auto";

export interface PersonalRuleCardLabels {
  readonly modes?: Partial<Record<PersonalRuleMode, string>> | undefined;
  readonly activeStatus?: string | undefined;
  readonly pausedStatus?: string | undefined;
  readonly formatForkedFrom?: ((forkedFrom: string) => string) | undefined;
  readonly simulateAction?: string | undefined;
  readonly forkAction?: string | undefined;
  readonly pauseAction?: string | undefined;
  readonly enableAction?: string | undefined;
  readonly revokeAction?: string | undefined;
  readonly confirmRevokeAction?: string | undefined;
  readonly triggerLabel?: string | undefined;
  readonly conditionLabel?: string | undefined;
  readonly executorLabel?: string | undefined;
  readonly timeoutLabel?: string | undefined;
  readonly quotaLabel?: string | undefined;
  readonly notifyLabel?: string | undefined;
  readonly checkpointsLabel?: string | undefined;
}

export type PersonalRuleCardProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  readonly title: string;
  readonly priority: number;
  readonly active: boolean;
  readonly mode: PersonalRuleMode;
  readonly triggerSummary: string;
  readonly conditionSummary: string;
  readonly executorLabel: string;
  readonly checkpoints?: readonly string[] | undefined;
  readonly timeoutLabel?: string | undefined;
  readonly quotaSummary?: string | undefined;
  readonly forkedFrom?: string | undefined;
  readonly personalOnlyNotice?: string | undefined;
  readonly notifyPolicyLabel?: string | undefined;
  readonly onToggle?: ((nextActive: boolean) => void) | undefined;
  readonly onSimulate?: (() => void) | undefined;
  readonly onFork?: (() => void) | undefined;
  readonly onRevoke?: (() => void | Promise<void>) | undefined;
  readonly footer?: ReactNode | undefined;
  readonly labels?: PersonalRuleCardLabels | undefined;
};

const MODE_META: Record<PersonalRuleMode, { label: string; tone: NonNullable<BadgeProps["tone"]> }> = {
  suggest: { label: "Read-only suggestion", tone: "info" },
  confirm_first: { label: "Ask before acting", tone: "warning" },
  handle: { label: "Auto-handle on match", tone: "success" },
  timeout_auto: { label: "Auto-takeover on timeout", tone: "info" },
};

/**
 * Shared Glass-Box card for rendering a personal Automation / Rule entry across
 * R&D Desk and Enterprise Desk without leaking underlying Flow/engine jargon.
 */
export function PersonalRuleCard({
  title,
  priority,
  active,
  mode,
  triggerSummary,
  conditionSummary,
  executorLabel,
  checkpoints,
  timeoutLabel,
  quotaSummary,
  forkedFrom,
  personalOnlyNotice,
  notifyPolicyLabel,
  onToggle,
  onSimulate,
  onFork,
  onRevoke,
  footer,
  labels,
  className,
  ...props
}: PersonalRuleCardProps) {
  const uiLabels = useUiLabels();
  const modeMeta = MODE_META[mode];
  const modeLabel = labels?.modes?.[mode] ?? modeMeta.label;
  const statusLabel = active
    ? (labels?.activeStatus ?? "Active")
    : (labels?.pausedStatus ?? "Paused");
  const forkedFromText = forkedFrom
    ? (labels?.formatForkedFrom ? labels.formatForkedFrom(forkedFrom) : `Forked from ${forkedFrom}`)
    : undefined;
  const simulateAction = labels?.simulateAction ?? "Simulate";
  const forkAction = labels?.forkAction ?? "Fork";
  const pauseAction = labels?.pauseAction ?? uiLabels.pause ?? "Pause";
  const enableAction = labels?.enableAction ?? "Enable";
  const revokeAction = labels?.revokeAction ?? "Revoke rule";
  const confirmRevokeAction = labels?.confirmRevokeAction ?? uiLabels.confirm ?? "Confirm revoke";
  const triggerFieldLabel = labels?.triggerLabel ?? "Trigger";
  const conditionFieldLabel = labels?.conditionLabel ?? "Condition";
  const executorFieldLabel = labels?.executorLabel ?? "Executor";
  const timeoutFieldLabel = labels?.timeoutLabel ?? "Timeout policy";
  const quotaFieldLabel = labels?.quotaLabel ?? "Quota";
  const notifyFieldLabel = labels?.notifyLabel ?? "Notifications";
  const checkpointsFieldLabel = labels?.checkpointsLabel ?? "Human checkpoints";

  return (
    <div
      className={cx("aw-personal-rule-card", className)}
      data-rule-active={active ? "true" : "false"}
      data-rule-mode={mode}
      style={{
        border: "1px solid var(--aw-border, rgba(148,163,184,0.28))",
        borderRadius: 10,
        padding: 12,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        opacity: active ? 1 : 0.7,
      }}
      {...props}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <StatusPill tone="neutral">{`#${priority}`}</StatusPill>
          <strong style={{ fontSize: 13.5 }}>{title}</strong>
          <StatusPill tone={modeMeta.tone}>{modeLabel}</StatusPill>
          <StatusPill tone={active ? "success" : "neutral"}>{statusLabel}</StatusPill>
          {forkedFromText && <StatusPill tone="neutral">{forkedFromText}</StatusPill>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {onSimulate && (
            <Button size="sm" variant="ghost" onClick={onSimulate}>
              {simulateAction}
            </Button>
          )}
          {onFork && (
            <Button size="sm" variant="ghost" onClick={onFork}>
              {forkAction}
            </Button>
          )}
          {onToggle && (
            <Button size="sm" variant="secondary" onClick={() => onToggle(!active)}>
              {active ? pauseAction : enableAction}
            </Button>
          )}
          {onRevoke && (
            <InlineConfirmButton
              label={revokeAction}
              confirmLabel={confirmRevokeAction}
              onConfirm={onRevoke}
            />
          )}
        </div>
      </div>

      <div style={{ fontSize: 12, display: "flex", flexWrap: "wrap", gap: 12, opacity: 0.9 }}>
        <span>{`${triggerFieldLabel}: ${triggerSummary}`}</span>
        <span>{`${conditionFieldLabel}: ${conditionSummary}`}</span>
        <span>{`${executorFieldLabel}: ${executorLabel}`}</span>
        {timeoutLabel && <span>{`${timeoutFieldLabel}: ${timeoutLabel}`}</span>}
        {quotaSummary && <span>{`${quotaFieldLabel}: ${quotaSummary}`}</span>}
        {notifyPolicyLabel && <span>{`${notifyFieldLabel}: ${notifyPolicyLabel}`}</span>}
      </div>

      {checkpoints && checkpoints.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontSize: 11.5 }}>
          <span style={{ opacity: 0.75 }}>{`${checkpointsFieldLabel}:`}</span>
          {checkpoints.map((cp) => (
            <StatusPill key={cp} tone="warning">
              <CirclePause size={12} aria-hidden="true" />
              {cp}
            </StatusPill>
          ))}
        </div>
      )}

      {personalOnlyNotice && (
        <div style={{ fontSize: 11.5, color: "var(--aw-danger, #dc2626)", display: "flex", alignItems: "center", gap: 4 }}>
          <LockKeyhole size={12} aria-hidden="true" />
          <span>{personalOnlyNotice}</span>
        </div>
      )}

      {footer}
    </div>
  );
}
