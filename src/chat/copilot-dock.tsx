import { useId, useRef, type HTMLAttributes, type ReactNode, type RefObject } from "react";
import { InlineNotice } from "../feedback/inline-notice.js";
import { cx } from "../internal/cx.js";
import { Drawer, type DrawerClasses, type DrawerSize } from "../overlays/drawer.js";
import { Button } from "../primitives/button.js";
import {
  useCopilotDock,
  type AdaptivePresentation,
  type IncomingDraftPrompt,
} from "./copilot-dock-headless.js";

export type { IncomingDraftPrompt } from "./copilot-dock-headless.js";

export type ChatDraftHandoffLabels = {
  readonly conflictMessage?: string;
  readonly replaceAction?: string;
  readonly keepAction?: string;
};

export type ChatDraftHandoffBannerProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  readonly conflict: IncomingDraftPrompt | null;
  readonly onReplace: () => void;
  readonly onKeep: () => void;
  readonly labels?: ChatDraftHandoffLabels;
};

/**
 * Non-destructive draft handoff banner: rendered above a chat composer when an
 * external shortcut (e.g. Cmd+K) sends a prompt while unsent user text exists.
 */
export function ChatDraftHandoffBanner({
  conflict,
  onReplace,
  onKeep,
  labels,
  className,
  ...props
}: ChatDraftHandoffBannerProps) {
  if (!conflict) return null;
  return (
    <div
      {...props}
      role="status"
      className={cx("ui-chat-draft-handoff", className)}
    >
      <InlineNotice tone="warning">
        <div className="ui-chat-draft-handoff__body">
          <span>
            {labels?.conflictMessage
              ?? "You already have an unsent draft. Replace it with the new prompt?"}
          </span>
          <div className="ui-chat-draft-handoff__actions">
            <Button type="button" size="sm" variant="primary" onClick={onReplace}>
              {labels?.replaceAction ?? "Replace draft"}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={onKeep}>
              {labels?.keepAction ?? "Keep current"}
            </Button>
          </div>
        </div>
      </InlineNotice>
    </div>
  );
}

export type CopilotDockLabels = {
  readonly closeLabel?: string;
  readonly formatContextSwitch?: (label: string) => ReactNode;
  readonly dismissContextSwitchLabel?: string;
};

export type CopilotDockProps = {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly children: ReactNode;
  readonly footer?: ReactNode;
  readonly size?: DrawerSize;
  readonly dockMediaQuery?: string;
  readonly yieldAuxiliaryMediaQuery?: string;
  readonly forcePresentation?: AdaptivePresentation;
  readonly activeContextLabel?: string;
  readonly keepMounted?: boolean;
  readonly restoreFocusTo?: RefObject<HTMLElement | null>;
  readonly classes?: DrawerClasses;
  readonly className?: string;
  readonly labels?: CopilotDockLabels;
};

/**
 * Persistent non-destructive Copilot Dock composing `@awaken/ui`'s single `Drawer`
 * engine:
 * - Docks inline on wide desktop viewports without obstructing the main workspace.
 * - Exposes `data-yield-auxiliary="true"` on medium-wide viewports so sibling right
 *   panels can cleanly yield width via CSS.
 * - Surfaces a non-destructive context-switch banner on navigation without aborting
 *   in-flight assistant streams.
 * - Falls back smoothly to a slide-over modal `Drawer` on narrow viewports.
 */
export function CopilotDock({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = "lg",
  dockMediaQuery = "(min-width: 80rem)",
  yieldAuxiliaryMediaQuery = "(max-width: 105rem)",
  forcePresentation,
  activeContextLabel,
  keepMounted = true,
  restoreFocusTo,
  classes,
  className,
  labels,
}: CopilotDockProps) {
  const dock = useCopilotDock({
    open,
    dockMediaQuery,
    yieldAuxiliaryMediaQuery,
    forcePresentation,
    activeContextLabel,
  });
  const dockSlotRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  if (!open && !keepMounted) return null;

  return (
    <>
      {dock.presentation === "inline" ? (
        <aside
          ref={dockSlotRef}
          aria-labelledby={titleId}
          className={cx("ui-copilot-dock", className)}
          data-open={open ? "true" : "false"}
          data-yield-auxiliary={dock.shouldYieldAuxiliarySlot ? "true" : undefined}
        />
      ) : null}
      <Drawer
        open={open}
        onOpenChange={onOpenChange}
        title={title}
        titleId={titleId}
        description={description}
        footer={footer}
        closeLabel={labels?.closeLabel ?? "Close assistant"}
        side="end"
        size={size}
        keepMounted={keepMounted}
        presentation={dock.presentation}
        inlineBehavior="persistent"
        inlineContainer={dock.presentation === "inline" ? dockSlotRef : undefined}
        {...(restoreFocusTo ? { restoreFocusTo } : {})}
        {...(classes ? { classes } : {})}
      >
        {dock.contextSwitchLabel ? (
          <div className="ui-copilot-dock__context-switch" role="status">
            <InlineNotice tone="info">
              <div className="ui-copilot-dock__context-switch-row">
                <span>
                  {labels?.formatContextSwitch
                    ? labels.formatContextSwitch(dock.contextSwitchLabel)
                    : `Context switched to ${dock.contextSwitchLabel}. Your conversation stays active.`}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={dock.dismissContextSwitch}
                >
                  {labels?.dismissContextSwitchLabel ?? "Dismiss"}
                </Button>
              </div>
            </InlineNotice>
          </div>
        ) : null}
        {children}
      </Drawer>
    </>
  );
}
