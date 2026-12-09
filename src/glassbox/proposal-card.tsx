import { useState, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../internal/cx.js";

export type GlassBoxProposalStatus = "pending" | "attention" | "approved" | "completed" | "rejected";
export type GlassBoxTone = "neutral" | "info" | "success" | "warning" | "danger";

export type GlassBoxDecisionBranch = {
  readonly branchKey: string;
  readonly title: ReactNode;
  readonly summary?: ReactNode;
  readonly impact?: ReactNode;
  readonly recommended?: boolean;
  readonly tone?: GlassBoxTone;
  readonly actionLabel?: ReactNode;
  readonly disabled?: boolean;
};

export type GlassBoxProposalLabels = {
  readonly expand?: string;
  readonly collapse?: string;
  readonly recommendedBadge?: string;
  readonly impactPrefix?: string;
  readonly defaultBranchAction?: string;
};

export type GlassBoxProposalCardProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  readonly status: GlassBoxProposalStatus;
  readonly isException?: boolean;
  readonly sourceLabel?: ReactNode;
  readonly statusLabel?: ReactNode;
  readonly headline: ReactNode;
  readonly receiptSummary?: ReactNode;
  readonly headerMeta?: ReactNode;
  readonly branches?: readonly GlassBoxDecisionBranch[];
  readonly onSelectBranch?: (branchKey: string) => void;
  readonly actions?: ReactNode;
  readonly details?: ReactNode;
  readonly defaultExpanded?: boolean;
  readonly expanded?: boolean;
  readonly onExpandedChange?: (expanded: boolean) => void;
  readonly labels?: GlassBoxProposalLabels;
  readonly children?: ReactNode;
};

/**
 * Exception-first collapsible Glass-Box proposal card:
 * - Auto-expands when `status` is `pending` / `attention` or `isException` is true,
 *   highlighting the core decision, side-by-side comparison branches, and actions.
 * - Compresses into a compact 1-line green/settled receipt strip when `approved`,
 *   `completed`, or `rejected`, with 1-click expansion to inspect full evidence & details.
 */
export function GlassBoxProposalCard({
  status,
  isException = false,
  sourceLabel,
  statusLabel,
  headline,
  receiptSummary,
  headerMeta,
  branches,
  onSelectBranch,
  actions,
  details,
  defaultExpanded,
  expanded: controlledExpanded,
  onExpandedChange,
  labels,
  children,
  className,
  ...props
}: GlassBoxProposalCardProps) {
  const needsHumanDecision = isException || status === "pending" || status === "attention";
  const [uncontrolledExpanded, setUncontrolledExpanded] = useState<boolean | null>(
    defaultExpanded ?? null
  );

  const isExpanded =
    controlledExpanded !== undefined
      ? controlledExpanded
      : uncontrolledExpanded !== null
        ? uncontrolledExpanded
        : needsHumanDecision;

  const hasExpandableBody = Boolean(
    children || details || (branches && branches.length > 0) || actions
  );

  const toggleExpanded = () => {
    const next = !isExpanded;
    if (controlledExpanded === undefined) {
      setUncontrolledExpanded(next);
    }
    onExpandedChange?.(next);
  };

  const tone = toneForStatus(status, isException);
  const expandLabel = labels?.expand ?? "Details";
  const collapseLabel = labels?.collapse ?? "Collapse";
  const recommendedBadge = labels?.recommendedBadge ?? "Recommended";
  const impactPrefix = labels?.impactPrefix ?? "Impact";
  const defaultBranchAction = labels?.defaultBranchAction ?? "Apply";

  return (
    <div
      {...props}
      className={cx("ui-gb-proposal", className)}
      data-status={status}
      data-tone={tone}
      data-exception={isException ? "true" : "false"}
      data-expanded={isExpanded ? "true" : "false"}
    >
      <div className="ui-gb-proposal__header">
        <div className="ui-gb-proposal__title-row">
          {sourceLabel !== undefined ? (
            <span className="ui-gb-chip" data-tone={isException ? "warning" : "info"}>
              {sourceLabel}
            </span>
          ) : null}
          {statusLabel !== undefined ? (
            <span className="ui-gb-chip" data-tone={tone}>
              {statusLabel}
            </span>
          ) : null}
          <strong className="ui-gb-proposal__headline">{headline}</strong>
        </div>
        <div className="ui-gb-proposal__header-right">
          {headerMeta}
          {hasExpandableBody ? (
            <button
              type="button"
              className="ui-gb-toggle"
              aria-expanded={isExpanded}
              onClick={toggleExpanded}
            >
              {isExpanded ? collapseLabel : expandLabel}
            </button>
          ) : null}
        </div>
      </div>

      {!isExpanded && receiptSummary !== undefined ? (
        <div className="ui-gb-proposal__receipt">{receiptSummary}</div>
      ) : null}

      {isExpanded ? (
        <div className="ui-gb-proposal__body">
          {children}

          {branches && branches.length > 0 ? (
            <div className="ui-gb-proposal__branches">
              {branches.map((branch) => (
                <div
                  key={branch.branchKey}
                  className="ui-gb-branch"
                  data-recommended={branch.recommended ? "true" : "false"}
                  data-tone={branch.tone ?? "neutral"}
                >
                  <div className="ui-gb-branch__content">
                    <div className="ui-gb-branch__head">
                      <strong className="ui-gb-branch__title">{branch.title}</strong>
                      {branch.recommended ? (
                        <span className="ui-gb-chip" data-tone={branch.tone ?? "warning"}>
                          {recommendedBadge}
                        </span>
                      ) : null}
                    </div>
                    {branch.summary !== undefined ? (
                      <div className="ui-gb-branch__summary">{branch.summary}</div>
                    ) : null}
                    {branch.impact !== undefined ? (
                      <div className="ui-gb-branch__impact">
                        {impactPrefix}: {branch.impact}
                      </div>
                    ) : null}
                  </div>
                  {onSelectBranch ? (
                    <button
                      type="button"
                      className="ui-button"
                      data-variant={branch.recommended ? "primary" : "secondary"}
                      data-size="sm"
                      disabled={branch.disabled}
                      onClick={() => onSelectBranch(branch.branchKey)}
                    >
                      {branch.actionLabel ?? defaultBranchAction}
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          {actions !== undefined ? <div className="ui-gb-proposal__actions">{actions}</div> : null}
          {details !== undefined ? <div className="ui-gb-proposal__details">{details}</div> : null}
          {receiptSummary !== undefined ? (
            <div className="ui-gb-proposal__receipt">{receiptSummary}</div>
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
