import { useId, type FormEvent, type ReactNode, type RefObject } from "react";
import { InlineNotice } from "../feedback/inline-notice.js";
import { cx } from "../../internal/cx.js";
import { Button, type ButtonProps } from "../primitives/button.js";
import { useUiLabels } from "../primitives/ui-labels.js";
import { Drawer, type DrawerClasses, type DrawerSide, type DrawerSize } from "./drawer.js";
import { useDirtyOverlayGuard } from "../../headless/form-drawer.js";

export type {
  UseDirtyOverlayGuardOptions,
  UseDirtyOverlayGuardResult,
} from "../../headless/form-drawer.js";
export { useDirtyOverlayGuard } from "../../headless/form-drawer.js";

export interface FormDrawerLabels {
  readonly close?: string | undefined;
  readonly submit?: string | undefined;
  readonly cancel?: string | undefined;
  readonly discardPrompt?: string | undefined;
  readonly confirmDiscard?: string | undefined;
  readonly keepEditing?: string | undefined;
}

export interface FormDrawerProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: ReactNode;
  readonly description?: ReactNode | undefined;
  readonly dirty?: boolean | undefined;
  readonly submitting?: boolean | undefined;
  readonly submitDisabled?: boolean | undefined;
  readonly onSubmit?: ((event: FormEvent<HTMLFormElement>) => void) | undefined;
  readonly formId?: string | undefined;
  readonly side?: DrawerSide | undefined;
  readonly size?: DrawerSize | undefined;
  readonly footerStart?: ReactNode | undefined;
  readonly submitButtonProps?: Omit<ButtonProps, "type" | "children" | "form"> | undefined;
  readonly cancelButtonProps?: Omit<ButtonProps, "type" | "children"> | undefined;
  readonly restoreFocusTo?: RefObject<HTMLElement | null> | undefined;
  readonly classes?: DrawerClasses | undefined;
  readonly className?: string | undefined;
  readonly labels?: FormDrawerLabels | undefined;
  readonly children: ReactNode;
}

/**
 * Form-hosting side Drawer with built-in unsaved-change protection:
 * - Cleanly closes when pristine.
 * - Intercepts backdrop press, Escape, close button, and Cancel when `dirty`,
 *   showing an inline discard confirmation bar without losing form state.
 * - Locks dismissal while `submitting` is true.
 */
export function FormDrawer({
  open,
  onOpenChange,
  title,
  description,
  dirty = false,
  submitting = false,
  submitDisabled = false,
  onSubmit,
  formId,
  side = "end",
  size = "md",
  footerStart,
  submitButtonProps,
  cancelButtonProps,
  restoreFocusTo,
  classes,
  className,
  labels,
  children,
}: FormDrawerProps) {
  const uiLabels = useUiLabels();
  const generatedFormId = useId();
  const effectiveFormId = formId ?? (onSubmit ? generatedFormId : undefined);
  const guard = useDirtyOverlayGuard({
    dirty,
    locked: submitting,
    onClose: () => onOpenChange(false),
  });

  const handleOpenChange = (nextOpen: boolean): boolean | void => {
    if (nextOpen) {
      guard.reset();
      onOpenChange(true);
      return;
    }
    return guard.requestClose();
  };

  const fdLabels = uiLabels.formDrawer;
  const footer = (
    <div className="ui-form-drawer__footer">
      {guard.confirmingDiscard ? (
        <InlineNotice tone="warning" className="ui-form-drawer__discard">
          <div className="ui-form-drawer__discard-row" role="alert">
            <span>{labels?.discardPrompt ?? fdLabels?.discardPrompt ?? "You have unsaved changes. Discard them?"}</span>
            <div className="ui-form-drawer__discard-actions">
              <Button type="button" size="sm" variant="danger" onClick={guard.confirmDiscard}>
                {labels?.confirmDiscard ?? fdLabels?.confirmDiscard ?? "Discard changes"}
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={guard.cancelDiscard}>
                {labels?.keepEditing ?? fdLabels?.keepEditing ?? "Keep editing"}
              </Button>
            </div>
          </div>
        </InlineNotice>
      ) : null}
      <div className="ui-form-drawer__actions">
        {footerStart ? <div className="ui-form-drawer__footer-start">{footerStart}</div> : null}
        <div className="ui-form-drawer__buttons">
          <Button
            variant="ghost"
            {...cancelButtonProps}
            type="button"
            data-slot="form-drawer-cancel"
            disabled={Boolean(submitting || cancelButtonProps?.disabled)}
            onClick={(event) => {
              cancelButtonProps?.onClick?.(event);
              if (!event.defaultPrevented) {
                guard.requestClose();
              }
            }}
          >
            {labels?.cancel ?? fdLabels?.cancel ?? uiLabels.cancel ?? "Cancel"}
          </Button>
          {onSubmit || formId ? (
            <Button
              variant="primary"
              {...submitButtonProps}
              type="submit"
              data-slot="form-drawer-submit"
              {...(effectiveFormId ? { form: effectiveFormId } : {})}
              loading={Boolean(submitting || submitButtonProps?.loading)}
              disabled={Boolean(submitting || submitDisabled || submitButtonProps?.disabled)}
            >
              {labels?.submit ?? fdLabels?.submit ?? uiLabels.submit ?? "Save"}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );

  const body = onSubmit ? (
    <form id={effectiveFormId} className="ui-form-drawer__form" onSubmit={onSubmit}>
      {children}
    </form>
  ) : (
    children
  );

  return (
    <Drawer
      open={open}
      onOpenChange={handleOpenChange}
      title={title}
      {...(description !== undefined ? { description } : {})}
      closeLabel={labels?.close ?? fdLabels?.close ?? uiLabels.close ?? "Close form"}
      side={side}
      size={size}
      footer={footer}
      {...(restoreFocusTo ? { restoreFocusTo } : {})}
      {...(classes ? { classes } : {})}
      className={cx("ui-form-drawer", className)}
    >
      {body}
    </Drawer>
  );
}
