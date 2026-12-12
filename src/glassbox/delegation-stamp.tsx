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

export type DelegationStampProps = HTMLAttributes<HTMLDivElement> & {
  /** Always a real accountable person (or the active supervisor for virtual workstations). */
  readonly accountableName: string;
  readonly state: DelegationExecutionState;
  readonly executorName?: string;
  readonly stepProgress?: string;
  readonly ruleVersionLabel?: string;
  readonly fallbackReason?: string;
  readonly canControl?: boolean;
  readonly onTakeOver?: () => void;
  readonly onPause?: () => void;
  readonly extra?: ReactNode;
};

const STATE_META: Record<
  DelegationExecutionState,
  { tone: NonNullable<BadgeProps["tone"]>; prefix: string; defaultDetail: string }
> = {
  human_only: { tone: "neutral", prefix: "人工处理", defaultDetail: "" },
  assistant_suggesting: { tone: "info", prefix: "✦ 助理预研中", defaultDetail: "只读建议" },
  delegated_running: { tone: "info", prefix: "✦ 按授权执行中", defaultDetail: "代本人执行" },
  awaiting_owner_confirm: { tone: "warning", prefix: "⏸ 待本人确认", defaultDetail: "子流程断点" },
  mandatory_personal_only: { tone: "danger", prefix: "🔒 必须本人审阅", defaultDetail: "项目强门禁" },
  virtual_workstation: { tone: "success", prefix: "✦ 虚拟工位执行", defaultDetail: "在职主管兜底" },
  fallback_to_human: { tone: "warning", prefix: "↩ 已退回本人", defaultDetail: "规则未生效" },
};

/**
 * Dual-identity Glass-Box delegation stamp:
 * Always preserves the accountable human as primary identity while making any
 * active Agent / sub-workflow execution, HITL breakpoint, or mandatory
 * personal-only lock explicitly visible.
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
  className,
  ...props
}: DelegationStampProps) {
  const meta = STATE_META[state];
  const parts: string[] = [meta.prefix];
  if (executorName) parts.push(executorName);
  if (stepProgress) parts.push(stepProgress);
  if (state === "fallback_to_human" && fallbackReason) parts.push(fallbackReason);
  else if (parts.length === 1 && meta.defaultDetail) parts.push(meta.defaultDetail);

  const primaryLabel =
    state === "virtual_workstation"
      ? `主管：${accountableName}`
      : accountableName;

  return (
    <div
      className={cx("aw-delegation-stamp", className)}
      data-delegation-state={state}
      style={{ display: "inline-flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}
      {...props}
    >
      <span style={{ fontWeight: 600, fontSize: 12.5 }}>{primaryLabel}</span>
      {state !== "human_only" && (
        <StatusPill tone={meta.tone}>{parts.join(" · ")}</StatusPill>
      )}
      {ruleVersionLabel && (
        <span style={{ fontSize: 11.5, opacity: 0.75 }}>{ruleVersionLabel}</span>
      )}
      {canControl && state === "delegated_running" && onPause && (
        <Button size="sm" variant="ghost" onClick={onPause}>
          暂停
        </Button>
      )}
      {canControl && (state === "delegated_running" || state === "awaiting_owner_confirm") && onTakeOver && (
        <Button size="sm" variant="secondary" onClick={onTakeOver}>
          我亲自接管
        </Button>
      )}
      {extra}
    </div>
  );
}
