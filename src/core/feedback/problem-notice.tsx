import type { HTMLAttributes, ReactNode } from "react";
import { sanitizeCitationHref } from "../../headless/verified-citations.js";
import { AlertTriangle, CircleAlert, Info } from "../../icons/index.js";
import { cx } from "../../internal/cx.js";
import { Button, type ButtonVariant } from "../primitives/button.js";
import { CopyButton } from "../primitives/copy-button.js";
import { useUiLabels } from "../primitives/ui-labels.js";

export type ProblemNoticeSeverity = "info" | "warning" | "danger";

export interface ProblemNoticeAction {
  readonly label: string;
  readonly onClick?: (() => void) | undefined;
  readonly href?: string | undefined;
  readonly variant?: ButtonVariant | undefined;
  readonly loading?: boolean | undefined;
  readonly disabled?: boolean | undefined;
}

export interface ProblemNoticeLinkProps {
  readonly href: string;
  readonly className: string;
  readonly children: ReactNode;
}

export interface ProblemNoticeLabels {
  readonly diagnosticToggle?: string | undefined;
  readonly diagnosticCodeLabel?: string | undefined;
  readonly copyDiagnostic?: string | undefined;
  readonly copiedDiagnostic?: string | undefined;
}

export type ProblemNoticeProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  readonly severity?: ProblemNoticeSeverity | undefined;
  readonly title: ReactNode;
  readonly summary: ReactNode;
  readonly primaryAction?: ProblemNoticeAction | undefined;
  readonly secondaryAction?: ProblemNoticeAction | undefined;
  /** Optional safe diagnostic reference/correlation ID (never raw backend diagnostic text). */
  readonly diagnosticId?: string | undefined;
  readonly renderLink?: ((props: ProblemNoticeLinkProps) => ReactNode) | undefined;
  readonly labels?: ProblemNoticeLabels | undefined;
};

function SeverityIcon({ severity }: { readonly severity: ProblemNoticeSeverity }) {
  if (severity === "danger") return <CircleAlert aria-hidden="true" />;
  if (severity === "warning") return <AlertTriangle aria-hidden="true" />;
  return <Info aria-hidden="true" />;
}

/**
 * Protocol-neutral recoverable problem card:
 * - Presents safe, actionable recovery steps without encoding HTTP/API semantics.
 * - Uses `role="alert"` for `danger` and `role="status"` for `warning`/`info`.
 * - Optionally tucks an opaque correlation/diagnostic ID behind a disclosure with copy support.
 *
 * - **When to use**: actionable failures or degraded states with retry/handoff actions and correlation IDs.
 * - **Instead use `InlineNotice`** for simple non-failure tips or passive warnings.
 * - **Instead use `ErrorState`** for full-page/section fatal load placeholders (e.g. inside `SurfaceGate`).
 */
export function ProblemNotice({
  severity = "warning",
  title,
  summary,
  primaryAction,
  secondaryAction,
  diagnosticId,
  renderLink,
  labels,
  className,
  ...props
}: ProblemNoticeProps) {
  const uiLabels = useUiLabels();
  const pnLabels = uiLabels.problemNotice;
  const renderAction = (action: ProblemNoticeAction, defaultVariant: ButtonVariant) => {
    const safeHref = sanitizeCitationHref(action.href);
    const variant = action.variant ?? defaultVariant;
    if (safeHref && !action.onClick) {
      if (renderLink) {
        return renderLink({
          href: safeHref,
          className: "ui-button",
          children: action.label,
        });
      }
      return (
        <a
          className="ui-button"
          data-size="sm"
          data-variant={variant}
          href={safeHref}
        >
          {action.label}
        </a>
      );
    }
    return (
      <Button
        type="button"
        size="sm"
        variant={variant}
        {...(action.loading !== undefined ? { loading: action.loading } : {})}
        {...(action.disabled !== undefined ? { disabled: action.disabled } : {})}
        onClick={action.onClick}
      >
        {action.label}
      </Button>
    );
  };

  return (
    <section
      {...props}
      className={cx("ui-problem-notice", className)}
      data-severity={severity}
      role={severity === "danger" ? "alert" : "status"}
    >
      <div className="ui-problem-notice__head">
        <span className="ui-problem-notice__icon">
          <SeverityIcon severity={severity} />
        </span>
        <div className="ui-problem-notice__copy">
          <strong className="ui-problem-notice__title">{title}</strong>
          <p className="ui-problem-notice__summary">{summary}</p>
        </div>
      </div>

      {primaryAction || secondaryAction ? (
        <div className="ui-problem-notice__actions">
          {primaryAction ? renderAction(primaryAction, severity === "danger" ? "primary" : "secondary") : null}
          {secondaryAction ? renderAction(secondaryAction, "ghost") : null}
        </div>
      ) : null}

      {diagnosticId ? (
        <details className="ui-problem-notice__diagnostic">
          <summary>{labels?.diagnosticToggle ?? pnLabels?.diagnosticToggle ?? "Diagnostic details"}</summary>
          <div className="ui-problem-notice__diagnostic-body">
            <span>{labels?.diagnosticCodeLabel ?? pnLabels?.diagnosticCodeLabel ?? "Reference"}:</span>
            <code dir="ltr">{diagnosticId}</code>
            <CopyButton
              value={diagnosticId}
              label={labels?.copyDiagnostic ?? pnLabels?.copyDiagnostic ?? uiLabels.copy ?? "Copy reference"}
              copiedLabel={labels?.copiedDiagnostic ?? pnLabels?.copiedDiagnostic ?? uiLabels.copied ?? "Copied"}
            />
          </div>
        </details>
      ) : null}
    </section>
  );
}
