import type { HTMLAttributes, ReactNode } from "react";
import { sanitizeCitationHref } from "../headless/verified-citations.js";
import { Badge } from "../core/data/badge.js";
import { ArrowLeft, X } from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { Button } from "../core/primitives/button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import type {} from "./ui-labels.js";

export interface ContextReturnLinkProps {
  readonly href: string;
  readonly className: string;
  readonly children: ReactNode;
}

export interface ContextReturnBarLabels {
  readonly regionLabel?: string | undefined;
  readonly backAction?: string | undefined;
  readonly clearAction?: string | undefined;
}

export type ContextReturnBarProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Validated relative or http(s) return URL preserving full scope & query filters. */
  readonly returnHref?: string | undefined;
  readonly returnLabel?: ReactNode | undefined;
  readonly onReturn?: (() => void) | undefined;
  readonly focusLabel?: ReactNode | undefined;
  readonly focusValue?: ReactNode | undefined;
  readonly onClearFocus?: (() => void) | undefined;
  readonly renderLink?: ((props: ContextReturnLinkProps) => ReactNode) | undefined;
  readonly labels?: ContextReturnBarLabels | undefined;
};

/**
 * Lossless cross-page handoff bar:
 * - Preserves full return URLs (workspace, project, filters) validated via `sanitizeCitationHref`.
 * - Surfaces the active drill-down / focus badge with an explicit clear action.
 */
export function ContextReturnBar({
  returnHref,
  returnLabel,
  onReturn,
  focusLabel,
  focusValue,
  onClearFocus,
  renderLink,
  labels,
  className,
  ...props
}: ContextReturnBarProps) {
  const uiLabels = useUiLabels();
  const crLabels = uiLabels.contextReturnBar;
  const safeHref = sanitizeCitationHref(returnHref);
  const hasReturn = Boolean(safeHref || onReturn);
  const hasFocus = focusValue !== undefined && focusValue !== null && focusValue !== "";

  if (!hasReturn && !hasFocus) return null;

  const backLabel = returnLabel ?? labels?.backAction ?? crLabels?.backAction ?? "Back";
  const returnContent = (
    <>
      <ArrowLeft aria-hidden="true" />
      <span>{backLabel}</span>
    </>
  );

  return (
    <div
      {...props}
      role="region"
      aria-label={labels?.regionLabel ?? crLabels?.regionLabel ?? "Active context"}
      className={cx("ui-context-return-bar", className)}
    >
      {safeHref ? (
        renderLink ? (
          renderLink({
            href: safeHref,
            className: "ui-button ui-context-return-bar__back",
            children: returnContent,
          })
        ) : (
          <a
            href={safeHref}
            className="ui-button ui-context-return-bar__back"
            data-size="sm"
            data-variant="ghost"
          >
            {returnContent}
          </a>
        )
      ) : onReturn ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          icon={<ArrowLeft aria-hidden="true" />}
          onClick={onReturn}
        >
          {backLabel}
        </Button>
      ) : null}

      {hasFocus ? (
        <div className="ui-context-return-bar__focus">
          {focusLabel ? <span className="ui-context-return-bar__focus-label">{focusLabel}</span> : null}
          <Badge tone="info">{focusValue}</Badge>
          {onClearFocus ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              icon={<X aria-hidden="true" />}
              onClick={onClearFocus}
            >
              {labels?.clearAction ?? crLabels?.clearAction ?? uiLabels.clear ?? "Clear filter"}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
