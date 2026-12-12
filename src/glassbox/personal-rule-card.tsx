import type { HTMLAttributes, ReactNode } from "react";
import { StatusPill, type BadgeProps } from "../data/badge.js";
import { cx } from "../internal/cx.js";
import { Button } from "../primitives/button.js";
import { InlineConfirmButton } from "./inline-confirm-button.js";

export type PersonalRuleMode = "suggest" | "confirm_first" | "handle" | "timeout_auto";

export type PersonalRuleCardProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  readonly title: string;
  readonly priority: number;
  readonly active: boolean;
  readonly mode: PersonalRuleMode;
  readonly triggerSummary: string;
  readonly conditionSummary: string;
  readonly executorLabel: string;
  readonly checkpoints?: readonly string[];
  readonly timeoutLabel?: string;
  readonly quotaSummary?: string;
  readonly forkedFrom?: string;
  readonly personalOnlyNotice?: string;
  readonly notifyPolicyLabel?: string;
  readonly onToggle?: (nextActive: boolean) => void;
  readonly onSimulate?: () => void;
  readonly onFork?: () => void;
  readonly onRevoke?: () => void | Promise<void>;
  readonly footer?: ReactNode;
};

const MODE_META: Record<PersonalRuleMode, { label: string; tone: NonNullable<BadgeProps["tone"]> }> = {
  suggest: { label: "只读建议", tone: "info" },
  confirm_first: { label: "先问我确认", tone: "warning" },
  handle: { label: "条件自动代办", tone: "success" },
  timeout_auto: { label: "超时自动托管", tone: "info" },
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
  className,
  ...props
}: PersonalRuleCardProps) {
  const modeMeta = MODE_META[mode];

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
          <StatusPill tone={modeMeta.tone}>{modeMeta.label}</StatusPill>
          <StatusPill tone={active ? "success" : "neutral"}>{active ? "已启用" : "已暂停"}</StatusPill>
          {forkedFrom && <StatusPill tone="neutral">{`Fork 自 ${forkedFrom}`}</StatusPill>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {onSimulate && (
            <Button size="sm" variant="ghost" onClick={onSimulate}>
              试算命中
            </Button>
          )}
          {onFork && (
            <Button size="sm" variant="ghost" onClick={onFork}>
              Fork 副本
            </Button>
          )}
          {onToggle && (
            <Button size="sm" variant="secondary" onClick={() => onToggle(!active)}>
              {active ? "暂停" : "启用"}
            </Button>
          )}
          {onRevoke && (
            <InlineConfirmButton
              label="撤销规则"
              confirmLabel="确认撤销"
              onConfirm={onRevoke}
            />
          )}
        </div>
      </div>

      <div style={{ fontSize: 12, display: "flex", flexWrap: "wrap", gap: 12, opacity: 0.9 }}>
        <span>触发：{triggerSummary}</span>
        <span>条件：{conditionSummary}</span>
        <span>执行体：{executorLabel}</span>
        {timeoutLabel && <span>超时策略：{timeoutLabel}</span>}
        {quotaSummary && <span>额度：{quotaSummary}</span>}
        {notifyPolicyLabel && <span>通知：{notifyPolicyLabel}</span>}
      </div>

      {checkpoints && checkpoints.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontSize: 11.5 }}>
          <span style={{ opacity: 0.75 }}>人工检查点：</span>
          {checkpoints.map((cp) => (
            <StatusPill key={cp} tone="warning">{`⏸ ${cp}`}</StatusPill>
          ))}
        </div>
      )}

      {personalOnlyNotice && (
        <div style={{ fontSize: 11.5, color: "var(--aw-danger, #dc2626)" }}>
          🔒 {personalOnlyNotice}
        </div>
      )}

      {footer}
    </div>
  );
}
