import { useId, useRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";
import { HeadlessAlertDialog, modalOpenChange } from "../../internal/headless/dialog.js";
import { cx } from "../../internal/cx.js";
import { Button } from "../primitives/button.js";

export interface AlertDialogImpact {
  readonly id: string;
  readonly content: ReactNode;
  readonly tone?: "neutral" | "safe" | "danger";
  readonly icon?: ReactNode;
}

export interface AlertDialogClasses {
  readonly backdrop?: string;
  readonly viewport?: string;
  readonly panel?: string;
  readonly header?: string;
  readonly icon?: string;
  readonly title?: string;
  readonly body?: string;
  readonly description?: string;
  readonly impacts?: string;
  readonly impact?: string;
  readonly safeImpact?: string;
  readonly impactIcon?: string;
  readonly footer?: string;
  readonly closeButton?: string;
  readonly cancelButton?: string;
  readonly confirmButton?: string;
}

export interface AlertDialogProps {
  readonly open: boolean;
  /** Return false to decline dismissal without processing close focus. */
  readonly onOpenChange: (open: boolean) => void;
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly children?: ReactNode;
  readonly impacts?: readonly AlertDialogImpact[];
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly onConfirm: () => void;
  readonly danger?: boolean;
  readonly icon?: ReactNode;
  readonly closeLabel?: string;
  readonly closeIcon?: ReactNode;
  readonly classes?: AlertDialogClasses;
  readonly role?: "alertdialog" | "dialog";
  readonly panelProps?: HTMLAttributes<HTMLDivElement>;
  readonly confirmButtonProps?: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick">;
  readonly cancelButtonProps?: ButtonHTMLAttributes<HTMLButtonElement>;
  /** Mount into a DOM portal (defaults to `true` in browsers, `false` in Node SSR). */
  readonly portal?: boolean | undefined;
}

/**
 * Declarative consequence-explicit confirmation dialog with safe initial focus on Cancel.
 *
 * - **When to use**: destructive confirmations with custom body content or an `impacts` list.
 * - **Instead use `useConfirm` (`ConfirmProvider`)** for imperative Promise-based yes/no confirmations.
 * - **Instead use `ConfirmCard`** (L3 `@awaken/ui/glassbox`) for high-trust mutations with Before→After diff, provenance, and idempotent retry.
 * - **Instead use `InlineConfirmButton`** for low-risk two-step accidental-click guards.
 */
export function AlertDialog({
  cancelLabel,
  confirmLabel,
  danger = false,
  description,
  children,
  impacts,
  onConfirm,
  onOpenChange,
  open,
  title,
  icon,
  closeLabel,
  closeIcon,
  classes,
  role = "alertdialog",
  panelProps,
  confirmButtonProps,
  cancelButtonProps,
  portal = typeof document !== "undefined",
}: AlertDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  if (!portal) {
    if (!open) return null;
    return (
      <div className={classes?.viewport ?? "ui-overlay__viewport"}>
        <div className={classes?.backdrop ?? "ui-overlay__backdrop"} />
        <div
          {...panelProps}
          aria-describedby={description ? descriptionId : undefined}
          aria-labelledby={titleId}
          aria-modal="true"
          className={cx(classes?.panel ?? "ui-alert-dialog", panelProps?.className)}
          role={role}
        >
          <h2 className={classes?.title ?? "ui-dialog__title"} id={titleId}>{title}</h2>
          <div className={classes?.body}>
            {description ? (
              <p className={classes?.description ?? "ui-dialog__description"} id={descriptionId}>{description}</p>
            ) : null}
            {children}
          </div>
          <footer className={classes?.footer ?? "ui-dialog__footer"}>
            <Button
              {...cancelButtonProps}
              className={cx(classes?.cancelButton, cancelButtonProps?.className)}
              onClick={() => onOpenChange(false)}
              type="button"
              variant="ghost"
            >
              {cancelLabel}
            </Button>
            <Button
              {...confirmButtonProps}
              className={cx(classes?.confirmButton, confirmButtonProps?.className)}
              onClick={onConfirm}
              type="button"
              variant={danger ? "danger" : "primary"}
            >
              {confirmLabel}
            </Button>
          </footer>
        </div>
      </div>
    );
  }

  return (
    <HeadlessAlertDialog.Root
      onOpenChange={modalOpenChange(onOpenChange)}
      open={open}
    >
      <HeadlessAlertDialog.Portal>
        <HeadlessAlertDialog.Backdrop className={classes?.backdrop ?? "ui-overlay__backdrop"} />
        <HeadlessAlertDialog.Viewport className={classes?.viewport ?? "ui-overlay__viewport"}>
          <HeadlessAlertDialog.Popup
            {...panelProps}
            aria-modal={open ? true : undefined}
            aria-describedby={description ? descriptionId : undefined}
            aria-labelledby={titleId}
            className={cx(classes?.panel ?? "ui-alert-dialog", panelProps?.className)}
            initialFocus={cancelRef}
            role={role}
          >
            {icon || closeLabel ? (
              <header className={classes?.header}>
                {icon ? <span className={classes?.icon} aria-hidden="true">{icon}</span> : null}
                <HeadlessAlertDialog.Title className={classes?.title} id={titleId}>
                  {title}
                </HeadlessAlertDialog.Title>
                {closeLabel ? (
                  <HeadlessAlertDialog.Close
                    aria-label={closeLabel}
                    render={<Button className={classes?.closeButton} variant="icon" />}
                  >
                    {closeIcon}
                  </HeadlessAlertDialog.Close>
                ) : null}
              </header>
            ) : (
              <HeadlessAlertDialog.Title className={classes?.title ?? "ui-dialog__title"} id={titleId}>
                {title}
              </HeadlessAlertDialog.Title>
            )}
            <div className={classes?.body}>
              {description ? (
                <HeadlessAlertDialog.Description
                  className={classes?.description ?? "ui-dialog__description"}
                  id={descriptionId}
                >
                  {description}
                </HeadlessAlertDialog.Description>
              ) : null}
            {children}
            {impacts && impacts.length > 0 ? (
              <ul className={classes?.impacts ?? "ui-alert-dialog__impacts"}>
                {impacts.map((impact) => (
                  <li
                    className={cx(
                      classes?.impact,
                      impact.tone === "safe" && classes?.safeImpact,
                    )}
                    data-tone={impact.tone ?? "neutral"}
                    key={impact.id}
                  >
                    {impact.icon ? (
                      <span className={classes?.impactIcon} aria-hidden="true">{impact.icon}</span>
                    ) : null}
                    {impact.content}
                  </li>
                ))}
              </ul>
            ) : null}
            </div>
            <footer className={classes?.footer ?? "ui-dialog__footer"}>
              <HeadlessAlertDialog.Close
                ref={cancelRef}
                render={<Button {...cancelButtonProps} className={cx(classes?.cancelButton, cancelButtonProps?.className)} variant="ghost" />}
              >
                {cancelLabel}
              </HeadlessAlertDialog.Close>
              <Button
                {...confirmButtonProps}
                className={cx(classes?.confirmButton, confirmButtonProps?.className)}
                onClick={onConfirm}
                variant={danger ? "danger" : "primary"}
              >
                {confirmLabel}
              </Button>
            </footer>
          </HeadlessAlertDialog.Popup>
        </HeadlessAlertDialog.Viewport>
      </HeadlessAlertDialog.Portal>
    </HeadlessAlertDialog.Root>
  );
}
