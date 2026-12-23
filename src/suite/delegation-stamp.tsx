import type { HTMLAttributes, ReactNode } from "react";
import { StatusPill, type BadgeProps } from "../core/data/badge.js";
import {
  CirclePause,
  CornerDownLeft,
  LockKeyhole,
  Sparkles,
  type IconComponent,
} from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { Button } from "../core/primitives/button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";

export type DelegationExecutionState =
  | "human_only"
  | "assistant_suggesting"
  | "delegated_running"
  | "awaiting_owner_confirm"
  | "mandatory_personal_only"
  | "virtual_workstation"
  | "fallback_to_human";

export interface DelegationStampStateCopy {
  readonly prefix: string;
  readonly defaultDetail?: string | undefined;
}

export interface DelegationStampLabels {
  readonly states?: Partial<Record<DelegationExecutionState, DelegationStampStateCopy>> | undefined;
  readonly pauseAction?: string | undefined;
  readonly takeOverAction?: string | undefined;
  readonly formatSupervisor?: ((accountableName: string) => string) | undefined;
}

export type DelegationStampProps = HTMLAttributes<HTMLDivElement> & {
  /** Always a real accountable person (or the active supervisor for virtual workstations). */
  readonly accountableName: string;
  readonly state: DelegationExecutionState;
  readonly executorName?: string | undefined;
  readonly stepProgress?: string | undefined;
  readonly ruleVersionLabel?: string | undefined;
  readonly fallbackReason?: string | undefined;
  readonly canControl?: boolean | undefined;
  readonly onTakeOver?: (() => void) | undefined;
  readonly onPause?: (() => void) | undefined;
  readonly extra?: ReactNode | undefined;
  readonly labels?: DelegationStampLabels | undefined;
};

const STATE_TONE: Record<DelegationExecutionState, NonNullable<BadgeProps["tone"]>> = {
  human_only: "neutral",
  assistant_suggesting: "info",
  delegated_running: "info",
  awaiting_owner_confirm: "warning",
  mandatory_personal_only: "danger",
  virtual_workstation: "success",
  fallback_to_human: "warning",
};

const STATE_ICON: Partial<Record<DelegationExecutionState, IconComponent>> = {
  assistant_suggesting: Sparkles,
  delegated_running: Sparkles,
  awaiting_owner_confirm: CirclePause,
  mandatory_personal_only: LockKeyhole,
  virtual_workstation: Sparkles,
  fallback_to_human: CornerDownLeft,
};

const DEFAULT_STATE_COPY: Record<DelegationExecutionState, { prefix: string; defaultDetail: string }> = {
  human_only: { prefix: "Human handled", defaultDetail: "" },
  assistant_suggesting: { prefix: "Assistant preparing", defaultDetail: "Read-only suggestion" },
  delegated_running: { prefix: "Delegated execution", defaultDetail: "Running on your behalf" },
  awaiting_owner_confirm: { prefix: "Awaiting confirmation", defaultDetail: "Checkpoint reached" },
  mandatory_personal_only: { prefix: "Personal review required", defaultDetail: "Project policy gate" },
  virtual_workstation: { prefix: "Virtual workstation", defaultDetail: "Supervised coverage" },
  fallback_to_human: { prefix: "Returned to owner", defaultDetail: "Rule not applied" },
};

/**
 * Dual-identity Glass-Box delegation stamp:
 * Always preserves the accountable human as primary identity while making any
 * active Agent / sub-workflow execution, HITL breakpoint, or mandatory
 * personal-only lock explicitly visible and fully localizable.
 */
export function DelegationStamp({
  accountableName,
  state,
  executorName,
  stepProgress,
  ruleVersionLabel,
  fallbackReason,
  canControl = false,
  onTakeOver,
  onPause,
  extra,
  labels,
  className,
  ...props
}: DelegationStampProps) {
  const uiLabels = useUiLabels();
  const tone = STATE_TONE[state];
  const StateIcon = STATE_ICON[state];
  const copy = labels?.states?.[state] ?? DEFAULT_STATE_COPY[state];
  const parts: string[] = [copy.prefix];
  if (executorName) parts.push(executorName);
  if (stepProgress) parts.push(stepProgress);
  if (state === "fallback_to_human" && fallbackReason) parts.push(fallbackReason);
  else if (parts.length === 1 && copy.defaultDetail) parts.push(copy.defaultDetail);

  const primaryLabel = state === "virtual_workstation"
    ? (labels?.formatSupervisor ? labels.formatSupervisor(accountableName) : `Supervisor: ${accountableName}`)
    : accountableName;

  return (
    <div
      className={cx("ui-delegation-stamp", "aw-delegation-stamp", className)}
      data-delegation-state={state}
      {...props}
    >
      <span className="ui-delegation-stamp__owner">{primaryLabel}</span>
      {state !== "human_only" ? (
        <StatusPill tone={tone}>
          {StateIcon ? <StateIcon size={12} aria-hidden="true" /> : null}
          {parts.join(" · ")}
        </StatusPill>
      ) : null}
      {ruleVersionLabel ? (
        <span className="ui-delegation-stamp__rule">{ruleVersionLabel}</span>
      ) : null}
      {canControl && state === "delegated_running" && onPause ? (
        <Button type="button" size="sm" variant="ghost" onClick={onPause}>
          {labels?.pauseAction ?? uiLabels.pause ?? "Pause"}
        </Button>
      ) : null}
      {canControl && (state === "delegated_running" || state === "awaiting_owner_confirm") && onTakeOver ? (
        <Button type="button" size="sm" variant="secondary" onClick={onTakeOver}>
          {labels?.takeOverAction ?? "Take over"}
        </Button>
      ) : null}
      {extra}
    </div>
  );
}
