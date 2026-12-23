import type { HTMLAttributes, ReactNode } from "react";
import { Badge, StatusPill } from "../core/data/badge.js";
import { DataTable, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "../core/data/table.js";
import { InlineNotice } from "../core/feedback/inline-notice.js";
import { AlertTriangle, CheckCircle2, LockKeyhole, RefreshCw, ShieldCheck } from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { Button } from "../core/primitives/button.js";
import { CopyButton } from "../core/primitives/copy-button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import type {} from "./ui-labels.js";
import {
  useConfirmCard,
  type ConfirmCardState,
  type ConfirmDiffRow,
} from "../headless/confirm-card.js";

export type { ConfirmCardState, ConfirmDiffRow } from "../headless/confirm-card.js";

export type ConfirmCardLabels = {
  readonly states?: Partial<Record<ConfirmCardState, string>>;
  readonly irreversibleBadge?: string;
  readonly fieldColumn?: string;
  readonly beforeColumn?: string;
  readonly afterColumn?: string;
  readonly provenanceColumn?: string;
  readonly editAction?: string;
  readonly dirtyNotice?: string;
  readonly staleNotice?: string;
  readonly unknownNotice?: string;
  readonly forbiddenNotice?: string;
  readonly confirmAction?: string;
  readonly cancelAction?: string;
  readonly refreshAction?: string;
  readonly retryOriginalAction?: string;
  readonly copyHandoffAction?: string;
  readonly copiedHandoffAction?: string;
  readonly formatFooter?: (actor: string, baseline: string) => ReactNode;
};

export type ConfirmCardProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  readonly state: ConfirmCardState;
  readonly headline: string;
  readonly summary: ReactNode;
  readonly changes?: readonly ConfirmDiffRow[];
  readonly irreversible?: boolean;
  readonly riskNotice?: ReactNode;
  readonly actorLabel?: string;
  readonly baselineRevision?: string;
  readonly dirtyAfterPreview?: boolean;
  readonly receiptSummary?: ReactNode;
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly onConfirm?: () => void;
  readonly onCancel?: () => void;
  readonly onRefresh?: () => void;
  readonly onRetryOriginal?: () => void;
  readonly handoffUrl?: string;
  readonly autoFocusOnSettlement?: boolean;
  readonly labels?: ConfirmCardLabels;
};

const DEFAULT_STATE_LABELS: Record<ConfirmCardState, string> = {
  preview: "Preview",
  confirming: "Confirming…",
  applied: "Applied",
  stale: "Data changed",
  unknown: "Outcome unknown",
  forbidden: "Not permitted",
  cancelled: "Withdrawn",
};

/**
 * 7-state inline confirmation card built on `useConfirmCard`:
 * renders Before -> After diff, field provenance, inline edit re-preview lock,
 * irreversibility warning, recovery controls, and single-use identity footer.
 */
/**
 * High-trust mutation confirmation card with Before→After diff table, provenance,
 * stale/unknown/forbidden recovery states, and idempotent replay (`useFrozenCommand`).
 *
 * - **When to use**: high-trust or irreversible write mutations needing explicit evidence review.
 * - **Instead use `GlassBoxProposalCard`** for multi-branch decision proposals that collapse into a receipt once settled.
 * - **Instead use `ChatApproval`** for lightweight approve/reject+note gates inside a chat transcript.
 * - **Instead use `AlertDialog` / `useConfirm`** for simple destructive confirmations without field diffs.
 */
export function ConfirmCard({
  state,
  headline,
  summary,
  changes,
  irreversible = false,
  riskNotice,
  actorLabel,
  baselineRevision,
  dirtyAfterPreview = false,
  receiptSummary,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  onRefresh,
  onRetryOriginal,
  handoffUrl,
  autoFocusOnSettlement = true,
  labels,
  className,
  ...props
}: ConfirmCardProps) {
  const uiLabels = useUiLabels();
  const ccLabels = uiLabels.confirmCard;
  const controller = useConfirmCard({
    state,
    changes,
    dirtyAfterPreview,
    autoFocusOnSettlement,
  });

  const stateLabel = labels?.states?.[state] ?? ccLabels?.states?.[state] ?? DEFAULT_STATE_LABELS[state];
  const shareUrl =
    handoffUrl ?? (typeof window !== "undefined" ? window.location.href : "");
  const formatFooter = labels?.formatFooter ?? ccLabels?.formatFooter;

  return (
    <section
      {...props}
      {...controller.regionProps}
      ref={controller.regionRef}
      aria-label={headline}
      data-irreversible={irreversible ? "true" : undefined}
      className={cx("ui-gb-confirm", className)}
    >
      <header className="ui-gb-confirm__header">
        <div className="ui-gb-confirm__title">
          <StatusPill tone={controller.tone}>{stateLabel}</StatusPill>
          {irreversible && state === "preview" ? (
            <Badge tone="warning">
              <AlertTriangle aria-hidden="true" />{" "}
              {labels?.irreversibleBadge ?? ccLabels?.irreversibleBadge ?? "Irreversible once confirmed"}
            </Badge>
          ) : null}
          <strong className="ui-gb-confirm__headline">{headline}</strong>
        </div>
        <p className="ui-gb-confirm__summary">{summary}</p>
      </header>

      {riskNotice && (state === "preview" || state === "confirming") ? (
        <InlineNotice tone="warning">{riskNotice}</InlineNotice>
      ) : null}

      {controller.effectiveChanges.length > 0 && state !== "cancelled" ? (
        <div className="ui-gb-confirm__diff-wrap" tabIndex={0}>
        <DataTable layout="auto" className="ui-gb-confirm__diff">
          <TableHead>
            <TableRow>
              <TableHeaderCell>{labels?.fieldColumn ?? ccLabels?.fieldColumn ?? "Field"}</TableHeaderCell>
              <TableHeaderCell>{labels?.beforeColumn ?? ccLabels?.beforeColumn ?? "Before"}</TableHeaderCell>
              <TableHeaderCell>{labels?.afterColumn ?? ccLabels?.afterColumn ?? "After"}</TableHeaderCell>
              {controller.showSourceColumn ? (
                <TableHeaderCell>{labels?.provenanceColumn ?? ccLabels?.provenanceColumn ?? "Provenance"}</TableHeaderCell>
              ) : null}
              {controller.showEditColumn ? <TableHeaderCell /> : null}
            </TableRow>
          </TableHead>
          <TableBody>
            {controller.effectiveChanges.map((row) => (
              <TableRow key={row.key}>
                <TableCell><strong>{row.label}</strong></TableCell>
                <TableCell className="ui-gb-confirm__before">{row.before ?? "—"}</TableCell>
                <TableCell className="ui-gb-confirm__after">{row.after}</TableCell>
                {controller.showSourceColumn ? (
                  <TableCell className="ui-gb-confirm__source">{row.source ?? "—"}</TableCell>
                ) : null}
                {controller.showEditColumn ? (
                  <TableCell>
                    {row.onEdit ? (
                      <Button type="button" size="sm" variant="ghost" onClick={row.onEdit}>
                        {labels?.editAction ?? ccLabels?.editAction ?? "Edit"}
                      </Button>
                    ) : null}
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </DataTable>
        </div>
      ) : null}

      {dirtyAfterPreview && state === "preview" ? (
        <InlineNotice tone="warning">
          {labels?.dirtyNotice ?? ccLabels?.dirtyNotice ?? "Re-preview required after editing."}
        </InlineNotice>
      ) : null}

      {state === "stale" ? (
        <InlineNotice tone="warning">
          {labels?.staleNotice ?? ccLabels?.staleNotice ?? "The underlying record changed before confirmation. Refresh and review the latest diff."}
        </InlineNotice>
      ) : null}

      {state === "unknown" ? (
        <InlineNotice tone="warning">
          {labels?.unknownNotice ?? ccLabels?.unknownNotice ?? "The response was lost. Retry using the original request rather than submitting a new change."}
        </InlineNotice>
      ) : null}

      {state === "forbidden" ? (
        <InlineNotice tone="danger">
          {labels?.forbiddenNotice ?? ccLabels?.forbiddenNotice ?? "Your current role cannot execute this change. Share this link with an authorized operator."}
        </InlineNotice>
      ) : null}

      {state === "applied" && receiptSummary ? (
        <div className="ui-gb-confirm__receipt">
          <CheckCircle2 aria-hidden="true" />
          <div>{receiptSummary}</div>
        </div>
      ) : null}

      <div className="ui-gb-confirm__actions">
        {(state === "preview" || state === "confirming") && onConfirm ? (
          <Button
            type="button"
            variant={irreversible ? "danger" : "primary"}
            disabled={!controller.canConfirm}
            loading={state === "confirming"}
            icon={<ShieldCheck aria-hidden="true" />}
            onClick={onConfirm}
          >
            {confirmLabel ?? labels?.confirmAction ?? ccLabels?.confirmAction ?? uiLabels.confirm ?? "Confirm and apply"}
          </Button>
        ) : null}
        {(state === "preview" || state === "confirming") && onCancel ? (
          <Button
            type="button"
            variant="ghost"
            disabled={state === "confirming"}
            onClick={onCancel}
          >
            {cancelLabel ?? labels?.cancelAction ?? ccLabels?.cancelAction ?? uiLabels.cancel ?? "Cancel"}
          </Button>
        ) : null}
        {state === "stale" && onRefresh ? (
          <Button type="button" variant="secondary" icon={<RefreshCw aria-hidden="true" />} onClick={onRefresh}>
            {labels?.refreshAction ?? ccLabels?.refreshAction ?? "Refresh latest state"}
          </Button>
        ) : null}
        {state === "unknown" && onRetryOriginal ? (
          <Button type="button" variant="primary" icon={<RefreshCw aria-hidden="true" />} onClick={onRetryOriginal}>
            {labels?.retryOriginalAction ?? ccLabels?.retryOriginalAction ?? uiLabels.retry ?? "Retry original request"}
          </Button>
        ) : null}
        {state === "forbidden" && shareUrl ? (
          <CopyButton
            value={shareUrl}
            label={labels?.copyHandoffAction ?? ccLabels?.copyHandoffAction ?? "Copy link for authorized operator"}
            copiedLabel={labels?.copiedHandoffAction ?? ccLabels?.copiedHandoffAction ?? "Link copied"}
          />
        ) : null}
      </div>

      {actorLabel || baselineRevision ? (
        <footer className="ui-gb-confirm__footer">
          <LockKeyhole aria-hidden="true" />
          <span>
            {formatFooter
              ? formatFooter(actorLabel ?? "Human", baselineRevision ?? "v1")
              : `Acting as ${actorLabel ?? "Human"} · Baseline ${baselineRevision ?? "v1"} · Single-use`}
          </span>
        </footer>
      ) : null}
    </section>
  );
}
