import { Fragment, useId, useState, type HTMLAttributes, type ReactNode } from "react";
import { ArrowRight, ChevronDown, ChevronRight } from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { Button } from "../core/primitives/button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import type {} from "./ui-labels.js";
import { StageStateIcon, type GlassBoxStageState } from "./stage-indicator.js";

export type GlassBoxDependencyNode = {
  readonly id: string;
  readonly label: ReactNode;
  readonly value: ReactNode;
  readonly detail?: ReactNode;
  readonly state?: GlassBoxStageState;
};

export type GlassBoxDependencyChainLabels = {
  readonly prefix?: string;
  readonly expand?: string;
  readonly collapse?: string;
  readonly stateLabels?: Partial<Record<GlassBoxStageState, string>>;
};

export type GlassBoxDependencyChainProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  readonly nodes: readonly GlassBoxDependencyNode[];
  readonly statusBadge?: ReactNode;
  readonly remediation?: ReactNode;
  readonly suffix?: ReactNode;
  readonly checks?: ReactNode;
  readonly defaultExpanded?: boolean;
  readonly expanded?: boolean;
  readonly onExpandedChange?: (expanded: boolean) => void;
  readonly autoExpandOnIssue?: boolean;
  readonly labels?: GlassBoxDependencyChainLabels;
};

const DEFAULT_STATE_LABELS: Record<GlassBoxStageState, string> = {
  pending: "Pending",
  running: "Running",
  done: "Done",
  warn: "Attention",
  blocked: "Blocked",
};

/**
 * Compact 1-line upstream-to-downstream dependency & impact chain bar that
 * expands into a multi-node visual grid on demand (or automatically when
 * `autoExpandOnIssue` sees a `warn` or `blocked` node). Supports header
 * remediation actions and footer deterministic checks.
 */
export function GlassBoxDependencyChain({
  nodes,
  statusBadge,
  remediation,
  suffix,
  checks,
  defaultExpanded = false,
  expanded: controlledExpanded,
  onExpandedChange,
  autoExpandOnIssue = false,
  labels,
  className,
  ...props
}: GlassBoxDependencyChainProps) {
  const uiLabels = useUiLabels();
  const dcLabels = uiLabels.glassBoxDependency;
  const issueNode = nodes.find((n) => n.state === "blocked" || n.state === "warn");
  const hasIssue = Boolean(issueNode);
  const autoOpen = defaultExpanded || (autoExpandOnIssue && hasIssue);

  const [override, setOverride] = useState<{
    readonly forIssue: boolean;
    readonly expanded: boolean;
  } | null>(null);
  const gridId = useId();

  const isExpanded =
    controlledExpanded !== undefined
      ? controlledExpanded
      : override !== null && override.forIssue === hasIssue
        ? override.expanded
        : autoOpen;

  const toggleExpanded = () => {
    const next = !isExpanded;
    if (controlledExpanded === undefined) {
      setOverride({ forIssue: hasIssue, expanded: next });
    }
    onExpandedChange?.(next);
  };

  const stateLabels = { ...DEFAULT_STATE_LABELS, ...dcLabels?.stateLabels, ...labels?.stateLabels };
  const prefix = labels?.prefix ?? dcLabels?.prefix ?? "Dependencies";
  const expandLabel = labels?.expand ?? dcLabels?.expand ?? uiLabels.details ?? "Inspect chain";
  const collapseLabel = labels?.collapse ?? dcLabels?.collapse ?? uiLabels.collapse ?? "Hide chain";

  return (
    <div
      {...props}
      className={cx("ui-gb-chain", className)}
      data-expanded={isExpanded ? "true" : "false"}
      data-has-issue={hasIssue ? "true" : "false"}
      data-issue-state={issueNode?.state ?? "none"}
    >
      <div className="ui-gb-chain__bar">
        <div className="ui-gb-chain__summary">
          <span className="ui-gb-chain__prefix">{prefix}</span>
          {nodes.map((node, index) => {
            const nodeState = node.state ?? "done";
            return (
              <Fragment key={node.id}>
                {index > 0 ? (
                  <ArrowRight aria-hidden="true" className="ui-gb-chain__arrow" size={12} />
                ) : null}
                <span className="ui-gb-chain__crumb" data-state={nodeState}>
                  <StageStateIcon state={nodeState} />
                  <span>{node.value}</span>
                  <span className="ui-visually-hidden"> ({stateLabels[nodeState]})</span>
                </span>
              </Fragment>
            );
          })}
          {statusBadge}
          {suffix}
        </div>
        <div className="ui-gb-chain__controls">
          {remediation}
          <Button
            aria-controls={gridId}
            aria-expanded={isExpanded}
            className="ui-gb-toggle"
            icon={isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            onClick={toggleExpanded}
            size="sm"
            variant="ghost"
          >
            {isExpanded ? collapseLabel : expandLabel}
          </Button>
        </div>
      </div>

      {isExpanded ? (
        <div className="ui-gb-chain__body" id={gridId}>
          <div className="ui-gb-chain__grid">
            {nodes.map((node) => {
              const nodeState = node.state ?? "done";
              return (
                <div key={node.id} className="ui-gb-chain__node" data-state={nodeState}>
                  <strong className="ui-gb-chain__node-label">
                    <StageStateIcon state={nodeState} />
                    <span>{node.label}</span>
                  </strong>
                  <div className="ui-gb-chain__node-value">{node.value}</div>
                  {node.detail !== undefined ? (
                    <div className="ui-gb-chain__node-detail">{node.detail}</div>
                  ) : null}
                </div>
              );
            })}
          </div>
          {checks !== undefined ? (
            <div className="ui-gb-chain__checks">{checks}</div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
