import { Fragment, useState, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../internal/cx.js";
import type { GlassBoxStageState } from "./pipeline-rail.js";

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
};

export type GlassBoxDependencyChainProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  readonly nodes: readonly GlassBoxDependencyNode[];
  readonly statusBadge?: ReactNode;
  readonly suffix?: ReactNode;
  readonly defaultExpanded?: boolean;
  readonly expanded?: boolean;
  readonly onExpandedChange?: (expanded: boolean) => void;
  readonly autoExpandOnIssue?: boolean;
  readonly labels?: GlassBoxDependencyChainLabels;
};

/**
 * Compact 1-line upstream-to-downstream dependency & impact chain bar that expands
 * into a multi-node visual grid on demand (or automatically on `warn`/`blocked` nodes).
 */
export function GlassBoxDependencyChain({
  nodes,
  statusBadge,
  suffix,
  defaultExpanded = false,
  expanded: controlledExpanded,
  onExpandedChange,
  autoExpandOnIssue = false,
  labels,
  className,
  ...props
}: GlassBoxDependencyChainProps) {
  const [uncontrolledExpanded, setUncontrolledExpanded] = useState<boolean | null>(null);
  const issueNode = nodes.find((n) => n.state === "blocked" || n.state === "warn");
  const hasIssue = Boolean(issueNode);

  const isExpanded =
    controlledExpanded !== undefined
      ? controlledExpanded
      : uncontrolledExpanded !== null
        ? uncontrolledExpanded
        : defaultExpanded || (autoExpandOnIssue && hasIssue);

  const toggleExpanded = () => {
    const next = !isExpanded;
    if (controlledExpanded === undefined) {
      setUncontrolledExpanded(next);
    }
    onExpandedChange?.(next);
  };

  const prefix = labels?.prefix ?? "Dependencies";
  const expandLabel = labels?.expand ?? "Inspect chain";
  const collapseLabel = labels?.collapse ?? "Hide chain";

  return (
    <div
      {...props}
      className={cx("ui-gb-chain", className)}
      data-has-issue={hasIssue ? "true" : "false"}
      data-expanded={isExpanded ? "true" : "false"}
    >
      <div className="ui-gb-chain__bar">
        <div className="ui-gb-chain__summary">
          <span className="ui-gb-chain__prefix">{prefix}:</span>
          {nodes.map((node, index) => (
            <Fragment key={node.id}>
              {index > 0 ? <span className="ui-gb-chain__arrow" aria-hidden="true">→</span> : null}
              <span className="ui-gb-chain__crumb" data-state={node.state ?? "done"}>
                {node.value}
              </span>
            </Fragment>
          ))}
          {statusBadge}
          {suffix}
        </div>
        <button
          type="button"
          className="ui-gb-toggle"
          aria-expanded={isExpanded}
          onClick={toggleExpanded}
        >
          {isExpanded ? collapseLabel : expandLabel}
        </button>
      </div>

      {isExpanded ? (
        <div className="ui-gb-chain__grid">
          {nodes.map((node) => (
            <div key={node.id} className="ui-gb-chain__node" data-state={node.state ?? "done"}>
              <strong className="ui-gb-chain__node-label">{node.label}</strong>
              <div className="ui-gb-chain__node-value">{node.value}</div>
              {node.detail !== undefined ? (
                <div className="ui-gb-chain__node-detail">{node.detail}</div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
