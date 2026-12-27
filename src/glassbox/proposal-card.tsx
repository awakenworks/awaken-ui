import { useId, useState, type HTMLAttributes, type ReactNode } from "react";
import { StatusPill } from "../core/data/badge.js";
import { ChevronDown, ChevronRight } from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { Button } from "../core/primitives/button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import type {} from "./ui-labels.js";
import type { GlassBoxTone } from "./stage-indicator.js";

export type { GlassBoxTone } from "./stage-indicator.js";
export type GlassBoxProposalStatus =
  | "pending"
  | "attention"
  | "approved"
  | "completed"
  | "rejected";

export type GlassBoxDecisionBranch = {
  readonly branchKey: string;
  readonly title: ReactNode;
  readonly summary?: ReactNode;
  readonly impact?: ReactNode;
  readonly recommended?: boolean;
  readonly tone?: GlassBoxTone;
  readonly actionLabel?: ReactNode;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  readonly testId?: string | undefined;
};

export type GlassBoxProposalTestIds = {
  readonly toggle?: string | undefined;
  readonly branches?: string | undefined;
};

export type GlassBoxProposalLabels = {
  readonly expand?: string;
  readonly collapse?: string;
  readonly recommendedBadge?: string;
  readonly impactPrefix?: string;
  readonly defaultBranchAction?: string;
  readonly formatImpact?: (impact: ReactNode) => ReactNode;
};

export type GlassBoxProposalCardProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  readonly status: GlassBoxProposalStatus;
  readonly isException?: boolean;
  readonly sourceLabel?: ReactNode;
  readonly statusLabel?: ReactNode;
  readonly confidence?: ReactNode;
  readonly headline: ReactNode;
  readonly receiptSummary?: ReactNode;
  readonly headerMeta?: ReactNode;
  readonly alerts?: readonly ReactNode[];
  readonly branches?: readonly GlassBoxDecisionBranch[];
  readonly onSelectBranch?: (branchKey: string) => void;
  readonly actions?: ReactNode;
  readonly details?: ReactNode;
  readonly defaultExpanded?: boolean;
  readonly expanded?: boolean;
  readonly onExpandedChange?: (expanded: boolean) => void;
  readonly labels?: GlassBoxProposalLabels;
  readonly testIds?: GlassBoxProposalTestIds | undefined;
  readonly children?: ReactNode;
};

/**
 * Exception-first collapsible Glass-Box proposal card:
 * - Auto-expands when `status` is `pending` / `attention` or `isException` is
 *   true, highlighting the core decision, side-by-side branches, and actions.
 * - Compresses into a compact 1-line settled receipt strip when `approved`,
 *   `completed`, or `rejected`, and re-syncs automatically if the decision
 *   state changes without requiring a React `key` reset.
 *
 * - **When to use**: multi-branch proposals or exception-first review queues.
 * - **Instead use `ConfirmCard`** for single high-trust mutations with Before→After diff and idempotent command replay.
 * - **Instead use `ChatApproval`** for simple approve/reject+note decisions inside a chat transcript.
 */
export function GlassBoxProposalCard({
  status,
  isException = false,
  sourceLabel,
  statusLabel,
  confidence,
  headline,
  receiptSummary,
  headerMeta,
  alerts,
  branches,
  onSelectBranch,
  actions,
  details,
  defaultExpanded,
  expanded: controlledExpanded,
  onExpandedChange,
  labels,
  testIds,
  children,
  className,
  ...props
}: GlassBoxProposalCardProps) {
  const uiLabels = useUiLabels();
  const needsHumanDecision = isException || status === "pending" || status === "attention";
  const [override, setOverride] = useState<{
    readonly forDecision: boolean;
    readonly expanded: boolean;
  } | null>(() =>
    defaultExpanded !== undefined
      ? { forDecision: needsHumanDecision, expanded: defaultExpanded }
      : null,
  );
  const bodyId = useId();

  const isExpanded =
    controlledExpanded !== undefined
      ? controlledExpanded
      : override !== null && override.forDecision === needsHumanDecision
        ? override.expanded
        : needsHumanDecision;

  const hasExpandableBody = Boolean(
    children || details || (alerts && alerts.length > 0) || (branches && branches.length > 0) || actions,
  );

  const toggleExpanded = () => {
    const next = !isExpanded;
    if (controlledExpanded === undefined) {
      setOverride({ forDecision: needsHumanDecision, expanded: next });
    }
    onExpandedChange?.(next);
  };

  const prLabels = uiLabels.glassBoxProposal;
  const tone = toneForStatus(status, isException);
  const expandLabel = labels?.expand ?? prLabels?.expand ?? uiLabels.details ?? "Details";
  const collapseLabel = labels?.collapse ?? prLabels?.collapse ?? uiLabels.collapse ?? "Collapse";
  const recommendedBadge = labels?.recommendedBadge ?? prLabels?.recommendedBadge ?? "Recommended";
  const impactPrefix = labels?.impactPrefix ?? prLabels?.impactPrefix ?? "Impact";
  const defaultBranchAction = labels?.defaultBranchAction ?? prLabels?.defaultBranchAction ?? "Apply";
  const formatImpact = labels?.formatImpact ?? prLabels?.formatImpact;

  return (
    <div
      {...props}
      className={cx("ui-gb-proposal", className)}
      data-exception={isException ? "true" : "false"}
      data-expanded={isExpanded ? "true" : "false"}
      data-status={status}
      data-tone={tone}
    >
      <div className="ui-gb-proposal__header">
        <div className="ui-gb-proposal__title-row">
          {sourceLabel !== undefined ? (
            <StatusPill tone={isException ? "warning" : "info"}>{sourceLabel}</StatusPill>
          ) : null}
          {statusLabel !== undefined ? (
            <StatusPill tone={tone}>{statusLabel}</StatusPill>
          ) : null}
          {confidence !== undefined ? (
            <StatusPill tone="neutral">{confidence}</StatusPill>
          ) : null}
          <strong className="ui-gb-proposal__headline">{headline}</strong>
        </div>
        <div className="ui-gb-proposal__header-right">
          {headerMeta}
          {hasExpandableBody ? (
            <Button
              aria-controls={bodyId}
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
          ) : null}
        </div>
      </div>

      {receiptSummary !== undefined ? (
        <div className="ui-gb-proposal__receipt">{receiptSummary}</div>
      ) : null}

      {isExpanded && hasExpandableBody ? (
        <div className="ui-gb-proposal__body" id={bodyId}>
          {alerts && alerts.length > 0 ? (
            <div className="ui-gb-proposal__alerts">
              {alerts.map((alert, idx) => (
                <StatusPill key={idx} tone="warning">
                  {alert}
                </StatusPill>
              ))}
            </div>
          ) : null}

          {children}

          {branches && branches.length > 0 ? (
            <div className="ui-gb-proposal__branches" data-testid={testIds?.branches}>
              {branches.map((branch) => (
                <div
                  key={branch.branchKey}
                  className="ui-gb-branch"
                  data-recommended={branch.recommended ? "true" : "false"}
                  data-testid={branch.testId}
                  data-tone={branch.tone ?? "neutral"}
                >
                  <div className="ui-gb-branch__content">
                    <div className="ui-gb-branch__head">
                      <strong className="ui-gb-branch__title">{branch.title}</strong>
                      {branch.recommended ? (
                        <StatusPill tone={branch.tone ?? "warning"}>
                          {recommendedBadge}
                        </StatusPill>
                      ) : null}
                    </div>
                    {branch.summary !== undefined ? (
                      <div className="ui-gb-branch__summary">{branch.summary}</div>
                    ) : null}
                    {branch.impact !== undefined ? (
                      <div className="ui-gb-branch__impact">
                        {formatImpact ? (
                          formatImpact(branch.impact)
                        ) : (
                          <>
                            {impactPrefix}: {branch.impact}
                          </>
                        )}
                      </div>
                    ) : null}
                  </div>
                  {onSelectBranch ? (
                    <Button
                      {...(branch.disabled !== undefined ? { disabled: branch.disabled } : {})}
                      {...(branch.loading !== undefined ? { loading: branch.loading } : {})}
                      onClick={() => onSelectBranch(branch.branchKey)}
                      size="sm"
                      variant={branch.recommended ? "primary" : "secondary"}
                    >
                      {branch.actionLabel ?? defaultBranchAction}
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          {actions !== undefined ? (
            <div className="ui-gb-proposal__actions">{actions}</div>
          ) : null}
          {details !== undefined ? (
            <div className="ui-gb-proposal__details">{details}</div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function toneForStatus(status: GlassBoxProposalStatus, isException: boolean): GlassBoxTone {
  if (isException || status === "attention") return "warning";
  if (status === "approved" || status === "completed") return "success";
  if (status === "rejected") return "danger";
  return "info";
}
