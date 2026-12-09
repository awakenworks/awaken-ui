import { useState, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../internal/cx.js";

export type GlassBoxStageState = "pending" | "running" | "done" | "warn" | "blocked";

export type GlassBoxPipelineStage = {
  readonly id: string;
  readonly order?: number;
  readonly title: ReactNode;
  readonly engineLabel?: ReactNode;
  readonly state: GlassBoxStageState;
  readonly metric?: ReactNode;
  readonly detail?: ReactNode;
};

export type GlassBoxPipelineRailLabels = {
  readonly badgePrefix?: string;
  readonly expand?: string;
  readonly collapse?: string;
  readonly enginePrefix?: string;
  readonly stateLabels?: Partial<Record<GlassBoxStageState, string>>;
};

export type GlassBoxPipelineRailProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  readonly stages: readonly GlassBoxPipelineStage[];
  readonly defaultExpanded?: boolean;
  readonly expanded?: boolean;
  readonly onExpandedChange?: (expanded: boolean) => void;
  readonly autoExpandOnIssue?: boolean;
  readonly labels?: GlassBoxPipelineRailLabels;
  readonly extraSummary?: ReactNode;
};

const DEFAULT_STATE_LABELS: Record<GlassBoxStageState, string> = {
  pending: "Pending",
  running: "Running",
  done: "Done",
  warn: "Attention",
  blocked: "Blocked",
};

/**
 * Compact 1-line Glass-Box execution rail (~34px tall by default) to protect
 * viewport budget while letting operators expand the full multi-stage execution
 * provenance on demand.
 */
export function GlassBoxPipelineRail({
  stages,
  defaultExpanded = false,
  expanded: controlledExpanded,
  onExpandedChange,
  autoExpandOnIssue = false,
  labels,
  extraSummary,
  className,
  ...props
}: GlassBoxPipelineRailProps) {
  const [uncontrolledExpanded, setUncontrolledExpanded] = useState<boolean | null>(null);
  const doneCount = stages.filter((s) => s.state === "done").length;
  const issueStage = stages.find((s) => s.state === "blocked" || s.state === "warn");
  const hasIssue = Boolean(issueStage);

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

  const stateLabels = { ...DEFAULT_STATE_LABELS, ...labels?.stateLabels };
  const badgePrefix = labels?.badgePrefix ?? "Pipeline";
  const expandLabel = labels?.expand ?? "Details";
  const collapseLabel = labels?.collapse ?? "Hide";
  const enginePrefix = labels?.enginePrefix ?? "Engine";

  return (
    <div
      {...props}
      className={cx("ui-gb-rail", className)}
      data-has-issue={hasIssue ? "true" : "false"}
      data-issue-state={issueStage?.state ?? "none"}
      data-expanded={isExpanded ? "true" : "false"}
    >
      <div className="ui-gb-rail__bar">
        <div className="ui-gb-rail__summary">
          <span className="ui-gb-chip" data-tone={hasIssue ? (issueStage?.state === "blocked" ? "danger" : "warning") : "info"}>
            {badgePrefix} {doneCount}/{stages.length}
          </span>
          <div className="ui-gb-rail__steps">
            {stages.map((stage, idx) => (
              <span
                key={stage.id}
                className="ui-gb-rail__step"
                data-state={stage.state}
              >
                {stage.order ?? idx + 1}.{stage.title}
              </span>
            ))}
          </div>
          {extraSummary}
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
        <div className="ui-gb-rail__grid">
          {stages.map((stage, idx) => (
            <div key={stage.id} className="ui-gb-rail__card" data-state={stage.state}>
              <div className="ui-gb-rail__card-head">
                <strong className="ui-gb-rail__card-title">
                  {stage.order ?? idx + 1}. {stage.title}
                </strong>
                <span className="ui-gb-chip" data-tone={toneForStage(stage.state)}>
                  {stateLabels[stage.state]}
                </span>
              </div>
              {stage.engineLabel !== undefined || stage.metric !== undefined ? (
                <div className="ui-gb-rail__card-meta">
                  {stage.engineLabel !== undefined ? <span>{enginePrefix}: {stage.engineLabel}</span> : null}
                  {stage.engineLabel !== undefined && stage.metric !== undefined ? <span aria-hidden="true"> · </span> : null}
                  {stage.metric !== undefined ? <span>{stage.metric}</span> : null}
                </div>
              ) : null}
              {stage.detail !== undefined ? <div className="ui-gb-rail__card-detail">{stage.detail}</div> : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function toneForStage(state: GlassBoxStageState): "success" | "info" | "warning" | "danger" | "neutral" {
  if (state === "done") return "success";
  if (state === "running") return "info";
  if (state === "warn") return "warning";
  if (state === "blocked") return "danger";
  return "neutral";
}
