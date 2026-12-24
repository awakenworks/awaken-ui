import { X } from "../../icons/index.js";
import {
  useId,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { HeadlessDialog, modalOpenChange, useModalPresentationFocus } from "../../internal/headless/dialog.js";
import { cx } from "../../internal/cx.js";
import { Button } from "../primitives/button.js";
import { useUiLabels } from "../primitives/ui-labels.js";
import { revealFocusTarget } from "../forms/reveal-and-focus.js";

export type DrawerSide = "start" | "end";
export type DrawerSize = "sm" | "md" | "lg";
export type DrawerClasses = {
  readonly backdrop?: string;
  readonly viewport?: string;
  readonly panel?: string;
  readonly header?: string;
  readonly title?: string;
  readonly body?: string;
  readonly footer?: string;
  readonly closeButton?: string;
};

export interface DrawerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  readonly open: boolean;
  /** Return false to decline dismissal without processing close focus. */
  readonly onOpenChange: (open: boolean) => void;
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly headerActions?: ReactNode;
  readonly children: ReactNode;
  readonly footer?: ReactNode;
  readonly side?: DrawerSide;
  readonly size?: DrawerSize;
  readonly closeLabel?: string | undefined;
  readonly closeButtonTestId?: string | undefined;
  readonly closeOnOutsidePress?: boolean;
  readonly titleId?: string;
  readonly closeIcon?: ReactNode;
  readonly classes?: DrawerClasses;
  /** Keep one child tree and its inputs while closed. */
  readonly keepMounted?: boolean;
  readonly modal?: boolean;
  /** Inline is a non-modal dock; overlay retains the default side panel. */
  readonly presentation?: "overlay" | "inline";
  /** Persistent docks keep page focus. Dismissible details use this same
   * engine's focus entry, popup-scoped Escape and explicit return target. */
  readonly inlineBehavior?: "persistent" | "dismissible";
  readonly inlineContainer?: HTMLElement | RefObject<HTMLElement | null> | undefined;
  readonly portalContainer?: HTMLElement | RefObject<HTMLElement | null>;
  /** Mount into a DOM portal (defaults to `true` in browsers, `false` in Node SSR so `renderToStaticMarkup` outputs semantic markup). */
  readonly portal?: boolean | undefined;
  readonly restoreFocusTo?: RefObject<HTMLElement | null>;
  readonly ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * Base side-panel engine for modal overlays, retained non-modal editors, and inline docks.
 *
 * - **When to use**: custom side panels or responsive docks when higher-level wrappers do not fit.
 * - **Instead use `FormDrawer`** for side forms with submit/cancel actions and dirty-close guard.
 * - **Instead use `AdaptiveDetailPanel`** (`@awaken/ui/workbench`) for responsive master-detail panels.
 * - **Instead use `CopilotDock`** (`@awaken/ui/ai`) for persistent conversational AI assistants.
 */
export function Drawer({
  children,
  className,
  classes,
  closeLabel,
  closeButtonTestId,
  closeIcon,
  closeOnOutsidePress = true,
  description,
  footer,
  headerActions,
  onOpenChange,
  open,
  keepMounted = false,
  modal = true,
  presentation = "overlay",
  inlineBehavior = "persistent",
  inlineContainer,
  portalContainer,
  portal = typeof document !== "undefined",
  ref,
  restoreFocusTo,
  side = "end",
  size = "md",
  title,
  titleId: suppliedTitleId,
  ...props
}: DrawerProps) {
  const uiLabels = useUiLabels();
  const resolvedCloseLabel = closeLabel ?? uiLabels.close ?? "Close";
  const generatedTitleId = useId();
  const titleId = suppliedTitleId ?? generatedTitleId;
  const descriptionId = useId();
  const popup = useRef<HTMLDivElement | null>(null);
  const requestedModal = presentation === "overlay" && modal;
  const persistentInline = presentation === "inline" && inlineBehavior === "persistent";
  // The host, and therefore React's Portal container, never changes. Moving
  // only this owned DOM host avoids remounting a conversation on resize.
  const [host] = useState(() => typeof document === "undefined" ? null : document.createElement("div"));
  useLayoutEffect(() => {
    if (!host) return;
    const selected = presentation === "inline" ? inlineContainer : portalContainer;
    const container = selected && ("current" in selected ? selected.current : selected);
    const destination = container ?? host.ownerDocument.body;
    if (host.parentNode === destination) return;
    host.className = "ui-drawer-host";
    const focused = host.ownerDocument.activeElement;
    const retainedFocus = focused instanceof HTMLElement && host.contains(focused) ? focused : null;
    const preserving = destination as HTMLElement & { moveBefore?: (node: Node, child: Node | null) => void };
    if (host.isConnected && preserving.moveBefore) preserving.moveBefore(host, null);
    else destination.appendChild(host);
    if (retainedFocus?.isConnected && !retainedFocus.closest("[hidden], [inert]")) retainedFocus.focus({ preventScroll: true });
  }, [host, presentation, inlineContainer, portalContainer]);
  useEffect(() => () => { host?.remove(); }, [host]);
  // Move the stable host out of a hidden dock before the same headless owner
  // normalizes focus for its modal presentation.
  const { modal: effectiveModal, origin: presentationOrigin } = useModalPresentationFocus(open, requestedModal, popup);
  const suspendedModal = requestedModal && !effectiveModal;
  const setPopup = useCallback((node: HTMLDivElement | null) => {
    popup.current = node;
    if (typeof ref === "function") {
      const cleanup = (ref as (value: HTMLDivElement | null) => void | (() => void))(node);
      if (typeof cleanup === "function") return () => { popup.current = null; cleanup(); };
    } else if (ref) ref.current = node;
    return undefined;
  }, [ref]);

  if (!portal) {
    if (!open && !keepMounted) return null;
    return (
      <div
        className={cx("ui-drawer__viewport", classes?.viewport)}
        data-presentation={presentation}
        hidden={keepMounted && !open || undefined}
      >
        {effectiveModal ? (
          <div className={cx("ui-overlay__backdrop", classes?.backdrop)} hidden={!open} />
        ) : null}
        <div
          {...props}
          aria-describedby={description ? descriptionId : undefined}
          aria-labelledby={titleId}
          aria-modal={open && effectiveModal ? true : undefined}
          className={cx("ui-drawer", classes?.panel, className)}
          data-presentation={presentation}
          data-side={side}
          data-size={size}
          hidden={keepMounted && !open || undefined}
          ref={setPopup}
          role={presentation === "inline" ? "region" : "dialog"}
        >
          <header className={cx("ui-dialog__header", classes?.header)}>
            <div className="ui-dialog__heading">
              <h2 className={cx("ui-dialog__title", classes?.title)} id={titleId}>{title}</h2>
              {description ? (
                <p className="ui-dialog__description" id={descriptionId}>{description}</p>
              ) : null}
            </div>
            <div className="ui-dialog__header-actions">
              {headerActions}
              <Button
                aria-label={resolvedCloseLabel}
                className={classes?.closeButton}
                data-testid={closeButtonTestId}
                onClick={() => onOpenChange(false)}
                size="sm"
                type="button"
                variant="icon"
              >
                {closeIcon ?? <X />}
              </Button>
            </div>
          </header>
          <div className={cx("ui-dialog__body", classes?.body)}>{children}</div>
          {footer ? <footer className={cx("ui-dialog__footer", classes?.footer)}>{footer}</footer> : null}
        </div>
      </div>
    );
  }

  return (
    <HeadlessDialog.Root
      disablePointerDismissal={presentation === "inline" || suspendedModal || !closeOnOutsidePress}
      modal={effectiveModal}
      onOpenChange={modalOpenChange(onOpenChange, {
        allowsEscape: !persistentInline,
        escapeWithin: !effectiveModal ? popup : undefined,
      })}
      open={open}
    >
      <HeadlessDialog.Portal container={host} keepMounted={keepMounted} className="ui-drawer__portal" data-presentation={presentation}>
        {effectiveModal ? <HeadlessDialog.Backdrop hidden={!open} className={cx("ui-overlay__backdrop", classes?.backdrop)} /> : null}
        <HeadlessDialog.Viewport hidden={keepMounted && !open || undefined} data-modal={effectiveModal && open || undefined} data-modal-suspended={suspendedModal || undefined}
          data-presentation={presentation} className={cx("ui-drawer__viewport", classes?.viewport)}>
          <HeadlessDialog.Popup
            {...props}
            aria-describedby={description ? descriptionId : undefined}
            aria-labelledby={titleId}
            className={cx("ui-drawer", classes?.panel, className)}
            data-side={side}
            data-size={size}
            data-presentation={presentation}
            hidden={keepMounted && !open || undefined}
            role={presentation === "inline" ? "region" : "dialog"}
            aria-modal={open && effectiveModal ? true : undefined}
            initialFocus={persistentInline ? false : undefined}
            finalFocus={persistentInline ? false : () => restoreFocusTo
              ? revealFocusTarget(restoreFocusTo.current, true) ?? null
              : presentationOrigin.current ? revealFocusTarget(presentationOrigin.current, true) ?? true : true}
            ref={setPopup}
          >
            <header className={cx("ui-dialog__header", classes?.header)}>
              <div className="ui-dialog__heading">
                <HeadlessDialog.Title className={cx("ui-dialog__title", classes?.title)} id={titleId}>
                  {title}
                </HeadlessDialog.Title>
                {description ? (
                  <HeadlessDialog.Description
                    className="ui-dialog__description"
                    id={descriptionId}
                  >
                    {description}
                  </HeadlessDialog.Description>
                ) : null}
              </div>
              <div className="ui-dialog__header-actions">
                {headerActions}
                <HeadlessDialog.Close
                  aria-label={resolvedCloseLabel}
                  data-testid={closeButtonTestId}
                  render={<Button className={classes?.closeButton} variant="icon" size="sm" />}
                >
                  {closeIcon ?? <X />}
                </HeadlessDialog.Close>
              </div>
            </header>
            <div className={cx("ui-dialog__body", classes?.body)}>{children}</div>
            {footer ? <footer className={cx("ui-dialog__footer", classes?.footer)}>{footer}</footer> : null}
          </HeadlessDialog.Popup>
        </HeadlessDialog.Viewport>
      </HeadlessDialog.Portal>
    </HeadlessDialog.Root>
  );
}
