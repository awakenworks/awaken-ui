import { useId, useState, type HTMLAttributes, type ReactNode } from "react";
import { StatusPill, type UiTone } from "../core/data/badge.js";
import { InlineNotice } from "../core/feedback/inline-notice.js";
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LoaderCircle,
  RefreshCw,
} from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { Button } from "../core/primitives/button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import type {} from "./ui-labels.js";

export type InlineObjectCardStatus =
  | "streaming"
  | "editing"
  | "submitting"
  | "committed"
  | "error"
  | "dismissed";

export type InlineObjectCardLabels = {
  readonly submit?: string | undefined;
  readonly submitting?: string | undefined;
  readonly dismiss?: string | undefined;
  readonly retry?: string | undefined;
  readonly details?: string | undefined;
  readonly collapse?: string | undefined;
  readonly open?: string | undefined;
  readonly statusStreaming?: string | undefined;
  readonly statusEditing?: string | undefined;
  readonly statusSubmitting?: string | undefined;
  readonly statusCommitted?: string | undefined;
  readonly statusError?: string | undefined;
  readonly statusDismissed?: string | undefined;
};

export type InlineObjectCardProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  readonly status: InlineObjectCardStatus;
  readonly title: ReactNode;
  readonly subtitle?: ReactNode | undefined;
  readonly sourceLabel?: ReactNode | undefined;
  readonly statusLabel?: ReactNode | undefined;
  readonly receiptSummary?: ReactNode | undefined;
  readonly openHref?: string | undefined;
  readonly onOpen?: (() => void) | undefined;
  readonly error?: ReactNode | undefined;
  readonly onSubmit?: (() => void) | undefined;
  readonly onDismiss?: (() => void) | undefined;
  readonly onRetry?: (() => void) | undefined;
  readonly submitDisabled?: boolean | undefined;
  readonly actions?: ReactNode | undefined;
  readonly details?: ReactNode | undefined;
  readonly defaultExpanded?: boolean | undefined;
  readonly expanded?: boolean | undefined;
  readonly onExpandedChange?: ((expanded: boolean) => void) | undefined;
  readonly labels?: InlineObjectCardLabels | undefined;
  readonly children?: ReactNode | undefined;
};

function toneForInlineStatus(status: InlineObjectCardStatus): UiTone {
  switch (status) {
    case "committed":
      return "success";
    case "error":
      return "danger";
    case "dismissed":
      return "neutral";
    case "streaming":
    case "editing":
    case "submitting":
    default:
      return "info";
  }
}

function isSafeOpenHref(href: string | undefined): string | undefined {
  if (!href) return undefined;
  const trimmed = href.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return trimmed;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

/**
 * Conversational inline editable object card:
 * - Expands automatically during `streaming`, `editing`, `submitting`, and `error`.
 * - Auto-collapses to a compact 1-line receipt on `committed` (or `dismissed`)
 *   while preserving expandable details so long threads stay clean.
 */
/**
 * Inline structured object card rendered inside a chat transcript for reviewing,
 * editing, and committing a newly generated or referenced entity.
 *
 * - **When to use**: AI generating a complete structured object inline in chat with submit/retry/open lifecycle.
 * - **Instead use `AiPatchPreview`** for applying selective field patches to an existing form.
 * - **Instead use `ChatApproval`** for simple approve/reject tool-call gates.
 */
export function InlineObjectCard({
  status,
  title,
  subtitle,
  sourceLabel,
  statusLabel,
  receiptSummary,
  openHref,
  onOpen,
  error,
  onSubmit,
  onDismiss,
  onRetry,
  submitDisabled = false,
  actions,
  details,
  defaultExpanded,
  expanded: controlledExpanded,
  onExpandedChange,
  labels,
  children,
  className,
  ...props
}: InlineObjectCardProps) {
  const uiLabels = useUiLabels();
  const isSettled = status === "committed" || status === "dismissed";
  const [override, setOverride] = useState<{
    readonly forSettled: boolean;
    readonly expanded: boolean;
  } | null>(() =>
    defaultExpanded !== undefined
      ? { forSettled: isSettled, expanded: defaultExpanded }
      : null,
  );
  const bodyId = useId();
  const titleId = useId();

  const isExpanded =
    controlledExpanded !== undefined
      ? controlledExpanded
      : override !== null && override.forSettled === isSettled
        ? override.expanded
        : !isSettled;

  const hasBody = Boolean(children || details || error || (!isSettled && (onSubmit || onDismiss || onRetry || actions)));

  const toggleExpanded = () => {
    const next = !isExpanded;
    if (controlledExpanded === undefined) {
      setOverride({ forSettled: isSettled, expanded: next });
    }
    onExpandedChange?.(next);
  };

  const defaultStatusText = (() => {
    switch (status) {
      case "streaming":
        return labels?.statusStreaming ?? uiLabels.inlineObject?.statusStreaming ?? "Drafting";
      case "editing":
        return labels?.statusEditing ?? uiLabels.inlineObject?.statusEditing ?? "Draft";
      case "submitting":
        return labels?.statusSubmitting ?? uiLabels.inlineObject?.statusSubmitting ?? "Saving";
      case "committed":
        return labels?.statusCommitted ?? uiLabels.inlineObject?.statusCommitted ?? "Saved";
      case "error":
        return labels?.statusError ?? uiLabels.inlineObject?.statusError ?? "Failed";
      case "dismissed":
        return labels?.statusDismissed ?? uiLabels.inlineObject?.statusDismissed ?? "Dismissed";
    }
  })();

  const submitLabel =
    labels?.submit ?? uiLabels.inlineObject?.submit ?? uiLabels.submit ?? "Confirm";
  const submittingLabel =
    labels?.submitting ?? uiLabels.inlineObject?.submitting ?? "Submitting...";
  const dismissLabel = labels?.dismiss ?? uiLabels.inlineObject?.dismiss ?? "Dismiss";
  const retryLabel = labels?.retry ?? uiLabels.inlineObject?.retry ?? uiLabels.retry ?? "Retry";
  const expandLabel = labels?.details ?? uiLabels.details ?? "Details";
  const collapseLabel = labels?.collapse ?? uiLabels.collapse ?? "Collapse";
  const openLabel = labels?.open ?? uiLabels.inlineObject?.open ?? "Open";
  const safeHref = isSafeOpenHref(openHref);
  const tone = toneForInlineStatus(status);

  return (
    <section
      {...props}
      aria-labelledby={titleId}
      className={cx("ui-inline-object-card", className)}
      data-expanded={isExpanded ? "true" : "false"}
      data-status={status}
      data-tone={tone}
    >
      <div className="ui-inline-object-card__header">
        <div className="ui-inline-object-card__title-row">
          {sourceLabel !== undefined ? (
            <StatusPill tone="neutral">{sourceLabel}</StatusPill>
          ) : null}
          <StatusPill tone={tone}>
            {status === "streaming" || status === "submitting" ? (
              <span className="ui-inline-object-card__pill-inline">
                <LoaderCircle className="ui-chat-thinking__icon" size={12} />
                {statusLabel ?? defaultStatusText}
              </span>
            ) : (
              (statusLabel ?? defaultStatusText)
            )}
          </StatusPill>
          <strong className="ui-inline-object-card__title" id={titleId}>
            {title}
          </strong>
          {isSettled && receiptSummary !== undefined ? (
            <span className="ui-inline-object-card__receipt-inline">{receiptSummary}</span>
          ) : null}
        </div>
        <div className="ui-inline-object-card__header-actions">
          {status === "committed" && safeHref ? (
            <a
              className="ui-button ui-inline-object-card__open-link"
              data-size="sm"
              data-variant="ghost"
              href={safeHref}
            >
              <span>{openLabel}</span>
              <ExternalLink size={14} />
            </a>
          ) : status === "committed" && onOpen ? (
            <Button
              icon={<ExternalLink size={14} />}
              onClick={onOpen}
              size="sm"
              variant="ghost"
            >
              {openLabel}
            </Button>
          ) : null}
          {hasBody ? (
            <Button
              aria-controls={bodyId}
              aria-expanded={isExpanded}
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

      {!isSettled && subtitle !== undefined ? (
        <div className="ui-inline-object-card__subtitle">{subtitle}</div>
      ) : null}

      {isExpanded && hasBody ? (
        <div className="ui-inline-object-card__body" id={bodyId}>
          {error !== undefined && error !== null ? (
            <InlineNotice tone="danger">{error}</InlineNotice>
          ) : null}

          {children ? <div className="ui-inline-object-card__content">{children}</div> : null}

          {details !== undefined ? (
            <div className="ui-inline-object-card__details">{details}</div>
          ) : null}

          {!isSettled && (onSubmit || onDismiss || onRetry || actions) ? (
            <div className="ui-inline-object-card__footer">
              {actions}
              <div className="ui-inline-object-card__footer-buttons">
                {status === "error" && onRetry ? (
                  <Button
                    icon={<RefreshCw size={14} />}
                    onClick={onRetry}
                    size="sm"
                    variant="secondary"
                  >
                    {retryLabel}
                  </Button>
                ) : null}
                {onDismiss ? (
                  <Button
                    disabled={status === "submitting"}
                    onClick={onDismiss}
                    size="sm"
                    variant="ghost"
                  >
                    {dismissLabel}
                  </Button>
                ) : null}
                {onSubmit ? (
                  <Button
                    disabled={submitDisabled || status === "streaming"}
                    loading={status === "submitting"}
                    loadingLabel={submittingLabel}
                    onClick={onSubmit}
                    size="sm"
                    variant="primary"
                  >
                    {submitLabel}
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
