import { useId, type ReactNode } from "react";
import { sanitizeCitationHref } from "../headless/verified-citations.js";
import { ErrorState } from "../core/feedback/state.js";
import { AlertTriangle, ChevronDown, ChevronRight } from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { Button } from "../core/primitives/button.js";
import { Panel } from "../core/surfaces/panel.js";
import {
  orderContextRows,
  summarizeContextPanel,
  type ContextPanelAction,
  type ContextPanelBlocker,
  type ContextPanelGroup,
  type ContextPanelRow,
  type ContextRowStatus,
} from "../pure/context-panel.js";

export type {
  ContextPanelAction,
  ContextPanelBlocker,
  ContextPanelGroup,
  ContextPanelGroupError,
  ContextPanelRow,
  ContextPanelSummary,
  ContextRowStatus,
} from "../pure/context-panel.js";
export { orderContextRows, summarizeContextPanel } from "../pure/context-panel.js";

export interface ContextPanelLinkProps {
  readonly href: string;
  readonly className: string;
  readonly children: ReactNode;
}

export interface ContextPanelLabels {
  readonly statuses?: Partial<Record<ContextRowStatus, string>> | undefined;
  readonly collapseAction?: string | undefined;
  readonly retryAction?: string | undefined;
  readonly formatUnavailableTitle?: ((groupTitle: string) => string) | undefined;
}

export interface ContextPanelProps {
  readonly title: string;
  /** Flat rows (backwards-compatible simple mode). */
  readonly rows?: readonly ContextPanelRow[] | undefined;
  /** Optional root blockers surfaced above all groups with direct repair actions. */
  readonly blockers?: readonly ContextPanelBlocker[] | undefined;
  /** Optional multi-group readiness sections with per-group empty/error/manage slots. */
  readonly groups?: readonly ContextPanelGroup[] | undefined;
  readonly collapsedSummary?: string | undefined;
  /** Optional controlled expand/collapse mode (renders compact summary trigger when `false`). */
  readonly expanded?: boolean | undefined;
  readonly onExpandedChange?: ((expanded: boolean) => void) | undefined;
  readonly renderLink?: ((props: ContextPanelLinkProps) => ReactNode) | undefined;
  readonly labels?: ContextPanelLabels | undefined;
  readonly className?: string | undefined;
}

const DEFAULT_STATUS_LABELS: Record<ContextRowStatus, string> = {
  connected: "Connected",
  attention: "Needs attention",
  disconnected: "Not connected",
  loading: "Checking…",
  unknown: "Status unavailable",
};

/**
 * Truthful capability & dependency status rail:
 * - Surfaces root `blockers` first, then `attention` and `unknown` rows before healthy items.
 * - Supports flat `rows`, multi-section `groups` (with per-group error/empty/manage slots),
 *   uncontrolled `<details>` folding, and controlled `expanded`/`onExpandedChange` toggling.
 * - Sanitizes all hrefs via `sanitizeCitationHref` and supports router adapters via `renderLink`.
 */
export function ContextPanel({
  title,
  rows,
  blockers,
  groups,
  collapsedSummary,
  expanded,
  onExpandedChange,
  renderLink,
  labels,
  className,
}: ContextPanelProps) {
  const panelId = useId();
  const summary = summarizeContextPanel({ blockers, rows, groups });
  const isControlled = typeof expanded === "boolean" && typeof onExpandedChange === "function";

  const renderAction = (action: ContextPanelAction, classNameValue: string) => {
    const safeHref = sanitizeCitationHref(action.href);
    if (safeHref && !action.onClick) {
      return renderLink ? (
        renderLink({ href: safeHref, className: classNameValue, children: action.label })
      ) : (
        <a className={classNameValue} href={safeHref}>{action.label}</a>
      );
    }
    return (
      <Button type="button" size="sm" variant="primary" onClick={action.onClick}>
        {action.label}
      </Button>
    );
  };

  const renderRowList = (items: readonly ContextPanelRow[]) => {
    const ordered = orderContextRows(items);
    return (
      <ul className="ui-context-panel__rows">
        {ordered.map((row) => {
          const statusText = row.status
            ? (labels?.statuses?.[row.status] ?? DEFAULT_STATUS_LABELS[row.status])
            : undefined;
          const trailing = [statusText, row.detail].filter(Boolean).join(" · ");
          const safeHref = sanitizeCitationHref(row.href);
          const inner = (
            <>
              <span className="ui-context-panel__text">
                <span className="ui-context-panel__label">{row.label}</span>
                {row.value ? <span className="ui-context-panel__value">{row.value}</span> : null}
                {trailing ? <span className="ui-context-panel__status">{trailing}</span> : null}
                {row.causalHint ? <span className="ui-context-panel__causal">{row.causalHint}</span> : null}
              </span>
              {safeHref || row.onOpen ? <ChevronRight aria-hidden="true" /> : null}
            </>
          );

          return (
            <li key={row.id} data-status={row.status}>
              {safeHref ? (
                renderLink ? (
                  renderLink({ href: safeHref, className: "ui-context-panel__row", children: inner })
                ) : (
                  <a className="ui-context-panel__row" href={safeHref} data-status={row.status}>
                    {inner}
                  </a>
                )
              ) : row.onOpen ? (
                <button
                  type="button"
                  className="ui-context-panel__row"
                  data-status={row.status}
                  onClick={row.onOpen}
                >
                  {inner}
                </button>
              ) : (
                <div className="ui-context-panel__row ui-context-panel__row--static" data-status={row.status}>
                  {inner}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    );
  };

  if (isControlled && !expanded) {
    return (
      <button
        type="button"
        className={cx("ui-context-panel__trigger", className)}
        aria-expanded="false"
        aria-controls={panelId}
        data-worst-status={summary.worstStatus}
        onClick={() => onExpandedChange(true)}
      >
        <span className="ui-context-panel__trigger-copy">
          <strong>{title}</strong>
          {collapsedSummary ? <span className="ui-context-panel__collapsed">{collapsedSummary}</span> : null}
        </span>
        <ChevronDown aria-hidden="true" />
      </button>
    );
  }

  const body = (
    <div className="ui-context-panel__content">
      {blockers && blockers.length > 0 ? (
        <div className="ui-context-panel__blockers">
          {blockers.map((blocker) => (
            <div className="ui-context-panel__blocker" key={blocker.id} role="status">
              <strong className="ui-context-panel__blocker-title">
                <AlertTriangle aria-hidden="true" />
                <span>{blocker.title}</span>
              </strong>
              <p className="ui-context-panel__blocker-body">{blocker.body}</p>
              {blocker.action ? renderAction(blocker.action, "ui-button ui-context-panel__blocker-action") : null}
            </div>
          ))}
        </div>
      ) : null}

      {rows && rows.length > 0 ? renderRowList(rows) : null}

      {groups && groups.length > 0 ? (
        <div className="ui-context-panel__groups">
          {groups.map((group) => {
            const headingId = `${panelId}-${group.id}`;
            return (
              <section className="ui-context-panel__group" key={group.id} aria-labelledby={headingId}>
                <h3 id={headingId} className="ui-context-panel__group-title">{group.title}</h3>
                {group.error ? (
                  <ErrorState
                    title={
                      group.error.title
                      ?? (labels?.formatUnavailableTitle
                        ? labels.formatUnavailableTitle(group.title)
                        : `${group.title} unavailable`)
                    }
                    body={group.error.body}
                    action={{
                      label: group.error.retryLabel ?? labels?.retryAction ?? "Try again",
                      onClick: group.error.onRetry,
                    }}
                  />
                ) : group.rows.length > 0 ? (
                  renderRowList(group.rows)
                ) : group.emptyLabel ? (
                  <p className="ui-context-panel__empty">{group.emptyLabel}</p>
                ) : null}
                {!group.error && group.manageAction
                  ? renderAction(group.manageAction, "ui-context-panel__manage")
                  : null}
              </section>
            );
          })}
        </div>
      ) : null}
    </div>
  );

  return (
    <Panel id={panelId} className={cx("ui-context-panel", className)} aria-label={title}>
      {isControlled ? (
        <>
          <div className="ui-context-panel__header">
            <h2 className="ui-context-panel__title">{title}</h2>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-expanded="true"
              aria-controls={panelId}
              onClick={() => onExpandedChange(false)}
            >
              {labels?.collapseAction ?? "Collapse"}
            </Button>
          </div>
          {body}
        </>
      ) : collapsedSummary ? (
        <details className="ui-context-panel__fold" open={summary.needsFocus || undefined}>
          <summary className="ui-context-panel__summary">
            <h2 className="ui-context-panel__title">{title}</h2>
            <span className="ui-context-panel__collapsed">{collapsedSummary}</span>
          </summary>
          {body}
        </details>
      ) : (
        <>
          <h2 className="ui-context-panel__title">{title}</h2>
          {body}
        </>
      )}
    </Panel>
  );
}
