import { useId, type ReactNode, type RefObject } from "react";
import { cx } from "../internal/cx.js";
import { Drawer, type DrawerProps } from "../core/overlays/drawer.js";
import {
  useAdaptiveDetailPanel,
  type AdaptivePresentation,
} from "../headless/adaptive-detail-panel.js";

export type { AdaptivePresentation } from "../headless/adaptive-detail-panel.js";

export type AdaptiveDetailPanelProps = Omit<
  DrawerProps,
  "presentation" | "inlineContainer" | "inlineBehavior"
> & {
  /** Media query switching from overlay Drawer to inline sticky side panel (default `(min-width: 72rem)`). */
  readonly inlineMediaQuery?: string;
  /** Optional explicit presentation override for tests or container-driven layouts. */
  readonly forcePresentation?: AdaptivePresentation;
  /** Fallback focus target if `restoreFocusTo` unmounts while the panel is open. */
  readonly fallbackFocusTo?: RefObject<HTMLElement | null>;
  /** Behavior while inline (`"dismissible"` enables Escape + focus return; `"persistent"` keeps focus on page). */
  readonly inlineBehavior?: "persistent" | "dismissible";
  readonly inlineClassName?: string;
  readonly children: ReactNode;
};

/**
 * Adaptive master-detail panel composing `@awaken/ui`'s single `Drawer` engine:
 * - On wide viewports, mounts inline inside a sticky side `<aside>` without blocking list interaction.
 * - On narrower viewports, smoothly transitions the same mounted child tree to a slide-over modal `Drawer`.
 */
export function AdaptiveDetailPanel({
  open,
  inlineMediaQuery = "(min-width: 72rem)",
  forcePresentation,
  restoreFocusTo,
  fallbackFocusTo,
  inlineBehavior = "dismissible",
  inlineClassName,
  side = "end",
  size = "md",
  keepMounted = false,
  ...drawerProps
}: AdaptiveDetailPanelProps) {
  const generatedTitleId = useId();
  const resolvedTitleId = drawerProps.titleId ?? generatedTitleId;
  const adaptive = useAdaptiveDetailPanel({
    open,
    inlineMediaQuery,
    forcePresentation,
    restoreFocusTo,
    fallbackFocusTo,
  });

  if (!open && !keepMounted) return null;

  return (
    <>
      {adaptive.isInline ? (
        <aside
          ref={adaptive.inlineContainerRef}
          aria-labelledby={resolvedTitleId}
          className={cx("ui-adaptive-detail", inlineClassName)}
          data-open={open ? "true" : "false"}
        />
      ) : null}
      <Drawer
        {...drawerProps}
        titleId={resolvedTitleId}
        open={open}
        side={side}
        size={size}
        keepMounted={keepMounted}
        presentation={adaptive.presentation}
        inlineBehavior={inlineBehavior}
        inlineContainer={adaptive.isInline ? adaptive.inlineContainerRef : undefined}
        restoreFocusTo={adaptive.effectiveRestoreFocusTo}
      />
    </>
  );
}
