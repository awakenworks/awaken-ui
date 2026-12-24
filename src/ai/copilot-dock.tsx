import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
} from "react";
import { InlineNotice } from "../core/feedback/inline-notice.js";
import { Maximize2, Minimize2 } from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { Drawer, type DrawerClasses, type DrawerSize } from "../core/overlays/drawer.js";
import { Button } from "../core/primitives/button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import type {} from "./ui-labels.js";
import {
  useCopilotDock,
  type AdaptivePresentation,
  type IncomingDraftPrompt,
} from "../headless/copilot-dock.js";

export type { IncomingDraftPrompt } from "../headless/copilot-dock.js";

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
  const uiLabels = useUiLabels();
  if (!conflict) return null;
  const dhLabels = uiLabels.draftHandoff;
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
              ?? dhLabels?.conflictMessage
              ?? "You already have an unsent draft. Replace it with the new prompt?"}
          </span>
          <div className="ui-chat-draft-handoff__actions">
            <Button type="button" size="sm" variant="primary" onClick={onReplace}>
              {labels?.replaceAction ?? dhLabels?.replaceAction ?? "Replace draft"}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={onKeep}>
              {labels?.keepAction ?? dhLabels?.keepAction ?? "Keep current"}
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
  readonly enterFocusModeLabel?: string;
  readonly exitFocusModeLabel?: string;
};

export type CopilotDockProps = {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly headerActions?: ReactNode;
  readonly children: ReactNode;
  readonly footer?: ReactNode;
  readonly size?: DrawerSize;
  readonly dockMediaQuery?: string;
  readonly yieldAuxiliaryMediaQuery?: string;
  readonly forcePresentation?: AdaptivePresentation;
  readonly activeContextLabel?: string;
  readonly keepMounted?: boolean;
  readonly restoreFocusTo?: RefObject<HTMLElement | null>;
  readonly allowFocusMode?: boolean;
  readonly focusMode?: boolean;
  readonly defaultFocusMode?: boolean;
  readonly onFocusModeChange?: (focusMode: boolean) => void;
  readonly classes?: DrawerClasses;
  readonly className?: string;
  readonly closeButtonTestId?: string | undefined;
  readonly labels?: CopilotDockLabels;
};

/**
 * Persistent non-destructive Copilot Dock composing `@awaken/ui`'s single `Drawer`
 * engine:
 * - Docks inline on wide desktop viewports without obstructing the main workspace.
 * - Exposes `data-yield-auxiliary="true"` on medium-wide viewports so sibling right
 *   panels can cleanly yield width via CSS.
 * - Optional Focus Mode (`allowFocusMode`) expands into a wide workspace overlay
 *   where pressing `Escape` exits Focus Mode first before closing the dock.
 * - Surfaces a non-destructive context-switch banner on navigation without aborting
 *   in-flight assistant streams.
 * - Falls back smoothly to a slide-over modal `Drawer` on narrow viewports.
 */
export function CopilotDock({
  open,
  onOpenChange,
  title,
  description,
  headerActions,
  children,
  footer,
  size = "lg",
  dockMediaQuery = "(min-width: 80rem)",
  yieldAuxiliaryMediaQuery = "(max-width: 105rem)",
  forcePresentation,
  activeContextLabel,
  keepMounted = true,
  restoreFocusTo,
  allowFocusMode = false,
  focusMode: controlledFocusMode,
  defaultFocusMode = false,
  onFocusModeChange,
  classes,
  className,
  closeButtonTestId,
  labels,
}: CopilotDockProps) {
  const uiLabels = useUiLabels();
  const [uncontrolledFocusMode, setUncontrolledFocusMode] = useState(defaultFocusMode);
  const focusEnabled = allowFocusMode || controlledFocusMode !== undefined;
  const isFocusMode = focusEnabled
    ? (controlledFocusMode ?? uncontrolledFocusMode)
    : false;

  const setFocusMode = useCallback(
    (next: boolean) => {
      if (controlledFocusMode === undefined) {
        setUncontrolledFocusMode(next);
      }
      onFocusModeChange?.(next);
    },
    [controlledFocusMode, onFocusModeChange],
  );

  const dock = useCopilotDock({
    open,
    dockMediaQuery,
    yieldAuxiliaryMediaQuery,
    forcePresentation,
    activeContextLabel,
  });
  const dockSlotRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  // Escape exits Focus Mode first without closing the dock or dropping session state.
  useEffect(() => {
    if (!open || !isFocusMode) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      setFocusMode(false);
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isFocusMode, open, setFocusMode]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen && isFocusMode && controlledFocusMode === undefined) {
        setUncontrolledFocusMode(false);
      }
      onOpenChange(nextOpen);
    },
    [controlledFocusMode, isFocusMode, onOpenChange],
  );

  if (!open && !keepMounted) return null;

  const effectivePresentation: AdaptivePresentation = isFocusMode
    ? "overlay"
    : dock.presentation;
  const closeLabel =
    labels?.closeLabel
    ?? uiLabels.copilotDock?.closeLabel
    ?? "Close assistant";
  const dismissContextLabel =
    labels?.dismissContextSwitchLabel
    ?? uiLabels.copilotDock?.dismissContextSwitchLabel
    ?? "Dismiss";
  const enterFocusLabel =
    labels?.enterFocusModeLabel
    ?? uiLabels.copilotDock?.enterFocusModeLabel
    ?? "Enter focus mode";
  const exitFocusLabel =
    labels?.exitFocusModeLabel
    ?? uiLabels.copilotDock?.exitFocusModeLabel
    ?? "Exit focus mode";

  const combinedHeaderActions =
    headerActions !== undefined || focusEnabled ? (
      <>
        {headerActions}
        {focusEnabled ? (
          <Button
            aria-label={isFocusMode ? exitFocusLabel : enterFocusLabel}
            aria-pressed={isFocusMode}
            icon={isFocusMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            onClick={() => setFocusMode(!isFocusMode)}
            size="sm"
            title={isFocusMode ? exitFocusLabel : enterFocusLabel}
            variant="icon"
          />
        ) : null}
      </>
    ) : undefined;

  const mergedClasses: DrawerClasses | undefined =
    classes || isFocusMode
      ? {
          ...classes,
          panel: cx(classes?.panel, isFocusMode && "ui-copilot-dock__panel--focus"),
        }
      : undefined;

  return (
    <>
      {effectivePresentation === "inline" ? (
        <aside
          ref={dockSlotRef}
          aria-labelledby={titleId}
          className={cx("ui-copilot-dock", className)}
          data-focus-mode="false"
          data-open={open ? "true" : "false"}
          data-yield-auxiliary={dock.shouldYieldAuxiliarySlot ? "true" : undefined}
        />
      ) : null}
      <Drawer
        open={open}
        onOpenChange={handleOpenChange}
        title={title}
        titleId={titleId}
        description={description}
        headerActions={combinedHeaderActions}
        footer={footer}
        closeLabel={closeLabel}
        closeButtonTestId={closeButtonTestId}
        side="end"
        size={size}
        keepMounted={keepMounted}
        presentation={effectivePresentation}
        inlineBehavior="persistent"
        inlineContainer={effectivePresentation === "inline" ? dockSlotRef : undefined}
        data-focus-mode={isFocusMode ? "true" : "false"}
        {...(restoreFocusTo ? { restoreFocusTo } : {})}
        {...(mergedClasses ? { classes: mergedClasses } : {})}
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
                  {dismissContextLabel}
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
