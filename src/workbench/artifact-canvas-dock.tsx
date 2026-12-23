import { useId, type HTMLAttributes, type ReactNode } from "react";
import { StatusPill } from "../core/data/badge.js";
import { InlineNotice } from "../core/feedback/inline-notice.js";
import { Button } from "../core/primitives/button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import { useDirtyOverlayGuard } from "../headless/form-drawer.js";
import { ExternalLink, X } from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { sanitizeCitationHref } from "../pure/verified-citations.js";
import type {} from "./ui-labels.js";

export type ArtifactCanvasDockLabels = {
  readonly dirtyBadge?: string | undefined;
  readonly openFullPage?: string | undefined;
  readonly close?: string | undefined;
  readonly discardPrompt?: string | undefined;
  readonly confirmDiscard?: string | undefined;
  readonly keepEditing?: string | undefined;
};

export interface ArtifactCanvasDockLinkProps {
  readonly href: string;
  readonly className: string;
  readonly "aria-label": string;
  readonly title: string;
  readonly children: ReactNode;
}

export type ArtifactCanvasDockProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  readonly open?: boolean | undefined;
  readonly title: ReactNode;
  readonly subtitle?: ReactNode | undefined;
  readonly revision?: ReactNode | undefined;
  readonly dirty?: boolean | undefined;
  /** When true together with `dirty`, intercepts Close with an inline discard confirmation bar. */
  readonly confirmDiscardOnClose?: boolean | undefined;
  readonly statusBadge?: ReactNode | undefined;
  readonly headerActions?: ReactNode | undefined;
  readonly footer?: ReactNode | undefined;
  readonly fullPageHref?: string | undefined;
  readonly renderLink?: ((props: ArtifactCanvasDockLinkProps) => ReactNode) | undefined;
  readonly onOpenFullPage?: (() => void) | undefined;
  readonly onClose?: (() => void) | undefined;
  readonly labels?: ArtifactCanvasDockLabels | undefined;
  readonly children: ReactNode;
};

/**
 * Inline split-pane artifact canvas for complex editors (agent configs,
 * multi-file bundles, workflow graphs, or traces) docked beside Copilot or a list.
 *
 * - **When to use**: persistent inline editor canvas with revision badge, dirty state,
 *   and full-page drill-out (`fullPageHref` / `renderLink`).
 * - **Instead use `AdaptiveDetailPanel`** when a master-detail inspector must collapse
 *   into a slide-over modal `Drawer` on narrow viewports.
 * - **Instead use `CopilotDock`** for persistent conversational AI assistants.
 * - **Instead use `FormDrawer`** for slide-over modal forms with submit/cancel footers.
 */
export function ArtifactCanvasDock({
  open = true,
  title,
  subtitle,
  revision,
  dirty = false,
  confirmDiscardOnClose = false,
  statusBadge,
  headerActions,
  footer,
  fullPageHref,
  renderLink,
  onOpenFullPage,
  onClose,
  labels,
  children,
  className,
  ...props
}: ArtifactCanvasDockProps) {
  const uiLabels = useUiLabels();
  const titleId = useId();
  const guard = useDirtyOverlayGuard({
    dirty: Boolean(dirty && confirmDiscardOnClose),
    onClose: () => onClose?.(),
  });

  if (!open) return null;

  const dirtyLabel =
    labels?.dirtyBadge ?? uiLabels.artifactCanvas?.dirtyBadge ?? "Unsaved changes";
  const openFullPageLabel =
    labels?.openFullPage ?? uiLabels.artifactCanvas?.openFullPage ?? "Open full page";
  const closeLabel =
    labels?.close ?? uiLabels.artifactCanvas?.close ?? uiLabels.close ?? "Close canvas";
  const safeHref = sanitizeCitationHref(fullPageHref);
  const fullPageContent = (
    <>
      <ExternalLink size={14} />
      <span>{openFullPageLabel}</span>
    </>
  );

  const handleCloseClick = () => {
    if (!onClose) return;
    if (confirmDiscardOnClose) {
      guard.requestClose();
      return;
    }
    onClose();
  };

  return (
    <section
      {...props}
      aria-labelledby={titleId}
      className={cx("ui-artifact-canvas-dock", className)}
      data-dirty={dirty ? "true" : "false"}
    >
      <header className="ui-artifact-canvas-dock__header">
        <div className="ui-artifact-canvas-dock__heading">
          <div className="ui-artifact-canvas-dock__title-row">
            <h2 className="ui-artifact-canvas-dock__title" id={titleId}>
              {title}
            </h2>
            {revision !== undefined ? (
              <StatusPill tone="neutral">{revision}</StatusPill>
            ) : null}
            {dirty ? <StatusPill tone="warning">{dirtyLabel}</StatusPill> : null}
            {statusBadge}
          </div>
          {subtitle !== undefined ? (
            <p className="ui-artifact-canvas-dock__subtitle">{subtitle}</p>
          ) : null}
        </div>
        <div className="ui-artifact-canvas-dock__actions">
          {headerActions}
          {safeHref ? (
            renderLink ? (
              renderLink({
                href: safeHref,
                className: "ui-button",
                "aria-label": openFullPageLabel,
                title: openFullPageLabel,
                children: fullPageContent,
              })
            ) : (
              <a
                aria-label={openFullPageLabel}
                className="ui-button"
                data-size="sm"
                data-variant="ghost"
                href={safeHref}
                title={openFullPageLabel}
              >
                {fullPageContent}
              </a>
            )
          ) : onOpenFullPage ? (
            <Button
              aria-label={openFullPageLabel}
              icon={<ExternalLink size={14} />}
              onClick={onOpenFullPage}
              size="sm"
              title={openFullPageLabel}
              variant="ghost"
            >
              {openFullPageLabel}
            </Button>
          ) : null}
          {onClose ? (
            <Button
              aria-label={closeLabel}
              icon={<X size={14} />}
              onClick={handleCloseClick}
              size="sm"
              title={closeLabel}
              variant="icon"
            />
          ) : null}
        </div>
      </header>
      {guard.confirmingDiscard ? (
        <InlineNotice tone="warning" className="ui-form-drawer__discard">
          <div className="ui-form-drawer__discard-row" role="alert">
            <span>{labels?.discardPrompt ?? "You have unsaved changes. Discard them?"}</span>
            <div className="ui-form-drawer__discard-actions">
              <Button type="button" size="sm" variant="danger" onClick={guard.confirmDiscard}>
                {labels?.confirmDiscard ?? "Discard changes"}
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={guard.cancelDiscard}>
                {labels?.keepEditing ?? "Keep editing"}
              </Button>
            </div>
          </div>
        </InlineNotice>
      ) : null}
      <div className="ui-artifact-canvas-dock__body">{children}</div>
      {footer !== undefined ? (
        <footer className="ui-artifact-canvas-dock__footer">{footer}</footer>
      ) : null}
    </section>
  );
}
