import type { ReactNode } from "react";
import { sanitizeCitationHref } from "../chat/verified-citations-headless.js";
import { ChevronRight } from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { Panel } from "./panel.js";
import {
  orderContextRows,
  type ContextPanelRow,
  type ContextRowStatus,
} from "./context-panel-headless.js";

export type { ContextPanelRow, ContextRowStatus } from "./context-panel-headless.js";

export interface ContextPanelLinkProps {
  readonly href: string;
  readonly className: string;
  readonly children: ReactNode;
}

export interface ContextPanelLabels {
  readonly statuses?: Partial<Record<ContextRowStatus, string>> | undefined;
}

export interface ContextPanelProps {
  readonly title: string;
  readonly rows: readonly ContextPanelRow[];
  readonly collapsedSummary?: string | undefined;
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
 * - Surfaces `attention` and `unknown` rows first (never mislabeling read failure as disconnected).
 * - Supports both native links (`href` + `renderLink`) and interactive action rows (`onOpen`).
 * - Supports optional causal hints (`causalHint`) connecting blockers to downstream dependencies.
 */
export function ContextPanel({
  title,
  rows,
  collapsedSummary,
  renderLink,
  labels,
  className,
}: ContextPanelProps) {
  const ordered = orderContextRows(rows);
  const needsFocus = ordered.some((row) => row.status === "attention" || row.status === "unknown");

  const list = (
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
              <span className="ui-context-panel__value">{row.value}</span>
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

  return (
    <Panel className={cx("ui-context-panel", className)} aria-label={title}>
      {collapsedSummary ? (
        <details className="ui-context-panel__fold" open={needsFocus || undefined}>
          <summary className="ui-context-panel__summary">
            <h2 className="ui-context-panel__title">{title}</h2>
            <span className="ui-context-panel__collapsed">{collapsedSummary}</span>
          </summary>
          {list}
        </details>
      ) : (
        <>
          <h2 className="ui-context-panel__title">{title}</h2>
          {list}
        </>
      )}
    </Panel>
  );
}
