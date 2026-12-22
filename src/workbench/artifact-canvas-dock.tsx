import { useId, type HTMLAttributes, type ReactNode } from "react";
import { StatusPill } from "../data/badge.js";
import { ExternalLink, X } from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { Button } from "../primitives/button.js";
import { useUiLabels } from "../primitives/ui-labels.js";

export type ArtifactCanvasDockLabels = {
  readonly dirtyBadge?: string | undefined;
  readonly openFullPage?: string | undefined;
  readonly close?: string | undefined;
};

export type ArtifactCanvasDockProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  readonly open?: boolean | undefined;
  readonly title: ReactNode;
  readonly subtitle?: ReactNode | undefined;
  readonly revision?: ReactNode | undefined;
  readonly dirty?: boolean | undefined;
  readonly statusBadge?: ReactNode | undefined;
  readonly headerActions?: ReactNode | undefined;
  readonly footer?: ReactNode | undefined;
  readonly fullPageHref?: string | undefined;
  readonly onOpenFullPage?: (() => void) | undefined;
  readonly onClose?: (() => void) | undefined;
  readonly labels?: ArtifactCanvasDockLabels | undefined;
  readonly children: ReactNode;
};

function isSafeFullPageHref(href: string | undefined): string | undefined {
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
 * Reusable side-by-side interactive artifact canvas dock for complex editors
 * (agent configuration, multi-file skill bundles, workflow graphs, or traces).
 */
export function ArtifactCanvasDock({
  open = true,
  title,
  subtitle,
  revision,
  dirty = false,
  statusBadge,
  headerActions,
  footer,
  fullPageHref,
  onOpenFullPage,
  onClose,
  labels,
  children,
  className,
  ...props
}: ArtifactCanvasDockProps) {
  const uiLabels = useUiLabels();
  const titleId = useId();

  if (!open) return null;

  const dirtyLabel =
    labels?.dirtyBadge ?? uiLabels.artifactCanvas?.dirtyBadge ?? "Unsaved changes";
  const openFullPageLabel =
    labels?.openFullPage ?? uiLabels.artifactCanvas?.openFullPage ?? "Open full page";
  const closeLabel =
    labels?.close ?? uiLabels.artifactCanvas?.close ?? uiLabels.close ?? "Close canvas";
  const safeHref = isSafeFullPageHref(fullPageHref);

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
            <a
              aria-label={openFullPageLabel}
              className="ui-button"
              data-size="sm"
              data-variant="ghost"
              href={safeHref}
              title={openFullPageLabel}
            >
              <ExternalLink size={14} />
              <span>{openFullPageLabel}</span>
            </a>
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
              onClick={onClose}
              size="sm"
              title={closeLabel}
              variant="icon"
            />
          ) : null}
        </div>
      </header>
      <div className="ui-artifact-canvas-dock__body">{children}</div>
      {footer !== undefined ? (
        <footer className="ui-artifact-canvas-dock__footer">{footer}</footer>
      ) : null}
    </section>
  );
}
