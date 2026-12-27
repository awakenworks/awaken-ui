import { useId, useState, type HTMLAttributes, type ReactNode } from "react";
import { StatusPill } from "../core/data/badge.js";
import { ChevronDown, ChevronRight } from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { Button } from "../core/primitives/button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import type {} from "./ui-labels.js";
import {
  StageStateIcon,
  toneForStageState,
  type GlassBoxStageState,
} from "./stage-indicator.js";

export type { GlassBoxStageState } from "./stage-indicator.js";

export type GlassBoxPipelineStage = {
  readonly id: string;
  readonly order?: number;
  readonly title: ReactNode;
  readonly engineLabel?: ReactNode;
  readonly state: GlassBoxStageState;
  readonly metric?: ReactNode;
  readonly detail?: ReactNode;
  readonly testId?: string | undefined;
};

export type GlassBoxPipelineRailTestIds = {
  readonly toggle?: string | undefined;
  readonly grid?: string | undefined;
};

export type GlassBoxPipelineRailLabels = {
  readonly badgePrefix?: string;
  readonly expand?: string;
  readonly collapse?: string;
  readonly enginePrefix?: string;
  readonly stateLabels?: Partial<Record<GlassBoxStageState, string>>;
  readonly formatSummary?: (doneCount: number, totalCount: number) => ReactNode;
  readonly formatEngine?: (engine: ReactNode) => ReactNode;
};

export type GlassBoxPipelineRailProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  readonly stages: readonly GlassBoxPipelineStage[];
  readonly defaultExpanded?: boolean;
  readonly expanded?: boolean;
  readonly onExpandedChange?: (expanded: boolean) => void;
  readonly autoExpandOnIssue?: boolean;
  readonly labels?: GlassBoxPipelineRailLabels;
  readonly testIds?: GlassBoxPipelineRailTestIds | undefined;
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
 * Compact 1-line Glass-Box execution rail to protect viewport budget while
 * letting operators expand the full multi-stage execution provenance on demand.
 * Automatically reveals details when `autoExpandOnIssue` sees a `warn` or
 * `blocked` stage and exposes non-color state icons in both collapsed and
 * expanded views.
 */
export function GlassBoxPipelineRail({
  stages,
  defaultExpanded = false,
  expanded: controlledExpanded,
  onExpandedChange,
  autoExpandOnIssue = false,
  labels,
  testIds,
  extraSummary,
  className,
  ...props
}: GlassBoxPipelineRailProps) {
  const uiLabels = useUiLabels();
  const doneCount = stages.filter((s) => s.state === "done").length;
  const issueStage = stages.find((s) => s.state === "blocked" || s.state === "warn");
  const hasIssue = Boolean(issueStage);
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

  const plLabels = uiLabels.glassBoxPipeline;
  const stateLabels = { ...DEFAULT_STATE_LABELS, ...plLabels?.stateLabels, ...labels?.stateLabels };
  const badgePrefix = labels?.badgePrefix ?? plLabels?.badgePrefix ?? "Pipeline";
  const expandLabel = labels?.expand ?? plLabels?.expand ?? uiLabels.details ?? "Details";
  const collapseLabel = labels?.collapse ?? plLabels?.collapse ?? uiLabels.collapse ?? "Hide";
  const enginePrefix = labels?.enginePrefix ?? plLabels?.enginePrefix ?? "Engine";
  const formatSummary = labels?.formatSummary ?? plLabels?.formatSummary;
  const formatEngine = labels?.formatEngine ?? plLabels?.formatEngine;
  const summaryText = formatSummary
    ? formatSummary(doneCount, stages.length)
    : `${badgePrefix} ${doneCount}/${stages.length}`;

  return (
    <div
      {...props}
      className={cx("ui-gb-rail", className)}
      data-expanded={isExpanded ? "true" : "false"}
      data-has-issue={hasIssue ? "true" : "false"}
      data-issue-state={issueStage?.state ?? "none"}
    >
      <div className="ui-gb-rail__bar">
        <div className="ui-gb-rail__summary">
          <StatusPill
            tone={
              hasIssue ? (issueStage?.state === "blocked" ? "danger" : "warning") : "info"
            }
          >
            {summaryText}
          </StatusPill>
          <div className="ui-gb-rail__steps">
            {stages.map((stage, idx) => (
              <span
                key={stage.id}
                className="ui-gb-rail__step"
                data-state={stage.state}
              >
                <StageStateIcon state={stage.state} />
                <span>
                  {stage.order ?? idx + 1}.{stage.title}
                </span>
                <span className="ui-visually-hidden"> ({stateLabels[stage.state]})</span>
              </span>
            ))}
          </div>
          {extraSummary}
        </div>
        <Button
          aria-controls={gridId}
          aria-expanded={isExpanded}
          className="ui-gb-toggle"
          data-testid={testIds?.toggle}
          icon={isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          onClick={toggleExpanded}
          size="sm"
          variant="ghost"
        >
          {isExpanded ? collapseLabel : expandLabel}
        </Button>
      </div>

      {isExpanded ? (
        <div className="ui-gb-rail__grid" data-testid={testIds?.grid} id={gridId}>
          {stages.map((stage, idx) => (
            <div key={stage.id} className="ui-gb-rail__card" data-state={stage.state} data-testid={stage.testId}>
              <div className="ui-gb-rail__card-head">
                <strong className="ui-gb-rail__card-title">
                  <StageStateIcon state={stage.state} />
                  <span>
                    {stage.order ?? idx + 1}. {stage.title}
                  </span>
                </strong>
                <StatusPill tone={toneForStageState(stage.state)}>
                  {stateLabels[stage.state]}
                </StatusPill>
              </div>
              {stage.engineLabel !== undefined || stage.metric !== undefined ? (
                <div className="ui-gb-rail__card-meta">
                  {stage.engineLabel !== undefined ? (
                    <span>
                      {formatEngine
                        ? formatEngine(stage.engineLabel)
                        : `${enginePrefix}: `}
                      {formatEngine ? null : stage.engineLabel}
                    </span>
                  ) : null}
                  {stage.engineLabel !== undefined && stage.metric !== undefined ? (
                    <span aria-hidden="true"> · </span>
                  ) : null}
                  {stage.metric !== undefined ? <span>{stage.metric}</span> : null}
                </div>
              ) : null}
              {stage.detail !== undefined ? (
                <div className="ui-gb-rail__card-detail">{stage.detail}</div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
