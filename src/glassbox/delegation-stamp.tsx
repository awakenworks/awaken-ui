import type { HTMLAttributes, ReactNode } from "react";
import { StatusPill, type BadgeProps } from "../data/badge.js";
import { cx } from "../internal/cx.js";
import { Button } from "../primitives/button.js";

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

const DEFAULT_STATE_COPY: Record<DelegationExecutionState, { prefix: string; defaultDetail: string }> = {
  human_only: { prefix: "人工处理", defaultDetail: "" },
  assistant_suggesting: { prefix: "✦ 助理预研中", defaultDetail: "只读建议" },
  delegated_running: { prefix: "✦ 按授权执行中", defaultDetail: "代本人执行" },
  awaiting_owner_confirm: { prefix: "⏸ 待本人确认", defaultDetail: "子流程断点" },
  mandatory_personal_only: { prefix: "🔒 必须本人审阅", defaultDetail: "项目强门禁" },
  virtual_workstation: { prefix: "✦ 虚拟工位执行", defaultDetail: "在职主管兜底" },
  fallback_to_human: { prefix: "↩ 已退回本人", defaultDetail: "规则未生效" },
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
  const tone = STATE_TONE[state];
  const copy = labels?.states?.[state] ?? DEFAULT_STATE_COPY[state];
  const parts: string[] = [copy.prefix];
  if (executorName) parts.push(executorName);
  if (stepProgress) parts.push(stepProgress);
  if (state === "fallback_to_human" && fallbackReason) parts.push(fallbackReason);
  else if (parts.length === 1 && copy.defaultDetail) parts.push(copy.defaultDetail);

  const primaryLabel = state === "virtual_workstation"
    ? (labels?.formatSupervisor ? labels.formatSupervisor(accountableName) : `主管：${accountableName}`)
    : accountableName;

  return (
    <div
      className={cx("ui-delegation-stamp", "aw-delegation-stamp", className)}
      data-delegation-state={state}
      {...props}
    >
      <span className="ui-delegation-stamp__owner">{primaryLabel}</span>
      {state !== "human_only" ? (
        <StatusPill tone={tone}>{parts.join(" · ")}</StatusPill>
      ) : null}
      {ruleVersionLabel ? (
        <span className="ui-delegation-stamp__rule">{ruleVersionLabel}</span>
      ) : null}
      {canControl && state === "delegated_running" && onPause ? (
        <Button type="button" size="sm" variant="ghost" onClick={onPause}>
          {labels?.pauseAction ?? "暂停"}
        </Button>
      ) : null}
      {canControl && (state === "delegated_running" || state === "awaiting_owner_confirm") && onTakeOver ? (
        <Button type="button" size="sm" variant="secondary" onClick={onTakeOver}>
          {labels?.takeOverAction ?? "我亲自接管"}
        </Button>
      ) : null}
      {extra}
    </div>
  );
}
