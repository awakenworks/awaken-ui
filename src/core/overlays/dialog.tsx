import { X } from "../../icons/index.js";
import {
  useId,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { HeadlessDialog, modalOpenChange } from "../../internal/headless/dialog.js";
import { cx } from "../../internal/cx.js";
import { Button } from "../primitives/button.js";
import { useUiLabels } from "../primitives/ui-labels.js";
import { revealFocusTarget } from "../forms/reveal-and-focus.js";

export type OverlaySize = "sm" | "md" | "lg";
export type DialogClasses = {
  readonly backdrop?: string;
  readonly viewport?: string;
  readonly panel?: string;
  readonly header?: string;
  readonly title?: string;
  readonly body?: string;
  readonly footer?: string;
  readonly closeButton?: string;
};

export interface DialogProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  readonly open: boolean;
  /** Return false to decline dismissal without processing close focus. */
  readonly onOpenChange: (open: boolean) => void;
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly children: ReactNode;
  readonly footer?: ReactNode;
  readonly size?: OverlaySize;
  readonly closeLabel?: string | undefined;
  readonly closeOnOutsidePress?: boolean;
  readonly initialFocus?: boolean;
  /** Caller-owned opener for forms whose native autofocus precedes modal
   * entry, or whose successful close unmounts the dialog immediately. */
  readonly restoreFocusTo?: RefObject<HTMLElement | null>;
  readonly titleId?: string;
  readonly closeIcon?: ReactNode;
  readonly classes?: DialogClasses;
  /** Mount into a DOM portal (defaults to `true` in browsers, `false` in Node SSR so `renderToStaticMarkup` outputs semantic dialog markup). */
  readonly portal?: boolean | undefined;
  readonly ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * Product-neutral modal dialog. The consumer owns copy and domain actions;
 * this component owns modal focus, dismissal, portal, and ARIA structure.
 *
 * - **When to use**: short focused decision, detail modal, or compact form.
 * - **Instead use `AlertDialog` / `useConfirm`** for destructive or consequence-explicit confirmations.
 * - **Instead use `FormDrawer`** for side-panel forms needing dirty-close protection.
 * - **Instead use `Drawer` / `AdaptiveDetailPanel`** for side panels and master-detail inspectors.
 */
export function Dialog({
  children,
  className,
  classes,
  closeLabel,
  closeIcon,
  closeOnOutsidePress = true,
  description,
  footer,
  initialFocus = true,
  restoreFocusTo,
  onOpenChange,
  open,
  portal = typeof document !== "undefined",
  ref,
  size = "md",
  title,
  titleId: suppliedTitleId,
  ...props
}: DialogProps) {
  const uiLabels = useUiLabels();
  const resolvedCloseLabel = closeLabel ?? uiLabels.close ?? "Close";
  const generatedTitleId = useId();
  const titleId = suppliedTitleId ?? generatedTitleId;
  const descriptionId = useId();

  if (!portal) {
    if (!open) return null;
    return (
      <div className={cx("ui-overlay__viewport", classes?.viewport)}>
        <div className={cx("ui-overlay__backdrop", classes?.backdrop)} />
        <div
          {...props}
          role="dialog"
          aria-modal="true"
          aria-describedby={description ? descriptionId : undefined}
          aria-labelledby={titleId}
          className={cx("ui-dialog", classes?.panel, className)}
          data-size={size}
          ref={ref}
        >
          <header className={cx("ui-dialog__header", classes?.header)}>
            <div className="ui-dialog__heading">
              <h2 className={cx("ui-dialog__title", classes?.title)} id={titleId}>{title}</h2>
              {description ? (
                <p className="ui-dialog__description" id={descriptionId}>{description}</p>
              ) : null}
            </div>
            <Button
              aria-label={resolvedCloseLabel}
              className={classes?.closeButton}
              onClick={() => onOpenChange(false)}
              size="sm"
              type="button"
              variant="icon"
            >
              {closeIcon ?? <X />}
            </Button>
          </header>
          <div className={cx("ui-dialog__body", classes?.body)}>{children}</div>
          {footer ? <footer className={cx("ui-dialog__footer", classes?.footer)}>{footer}</footer> : null}
        </div>
      </div>
    );
  }

  return (
    <HeadlessDialog.Root
      disablePointerDismissal={!closeOnOutsidePress}
      onOpenChange={modalOpenChange(onOpenChange)}
      open={open}
    >
      <HeadlessDialog.Portal>
        <HeadlessDialog.Backdrop className={cx("ui-overlay__backdrop", classes?.backdrop)} />
        <HeadlessDialog.Viewport className={cx("ui-overlay__viewport", classes?.viewport)}>
          <HeadlessDialog.Popup
            {...props}
            aria-modal={open ? true : undefined}
            aria-describedby={description ? descriptionId : undefined}
            aria-labelledby={titleId}
            className={cx("ui-dialog", classes?.panel, className)}
            data-size={size}
            initialFocus={initialFocus}
            finalFocus={restoreFocusTo ? () => revealFocusTarget(restoreFocusTo.current, true) ?? null : undefined}
            ref={ref}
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
              <HeadlessDialog.Close
                aria-label={resolvedCloseLabel}
                render={<Button className={classes?.closeButton} variant="icon" size="sm" />}
              >
                {closeIcon ?? <X />}
              </HeadlessDialog.Close>
            </header>
            <div className={cx("ui-dialog__body", classes?.body)}>{children}</div>
            {footer ? <footer className={cx("ui-dialog__footer", classes?.footer)}>{footer}</footer> : null}
          </HeadlessDialog.Popup>
        </HeadlessDialog.Viewport>
      </HeadlessDialog.Portal>
    </HeadlessDialog.Root>
  );
}
