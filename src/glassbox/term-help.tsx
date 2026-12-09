import {
  forwardRef,
  useId,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cx } from "../internal/cx.js";
import { HeadlessPopover } from "../internal/headless/popover.js";

export type TermHelpLabels = {
  readonly purpose?: string;
  readonly benefit?: string;
  readonly term?: string;
  readonly triggerAriaPrefix?: string;
  readonly formatTriggerAriaLabel?: (term: string) => string;
};

export type TermHelpProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  readonly purpose: ReactNode;
  readonly benefit: ReactNode;
  readonly term: ReactNode;
  readonly labels?: TermHelpLabels;
  readonly triggerText?: string;
  readonly open?: boolean;
  readonly defaultOpen?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
};

/**
 * Lightweight `?` glossary trigger backed by a viewport-bounded headless
 * popover with a strict 3-part layout (Purpose / Benefit / Technical Term).
 * Delegates portal positioning, collision avoidance, Escape, and outside
 * dismissal to the private headless popover layer.
 */
export const TermHelp = forwardRef<HTMLButtonElement, TermHelpProps>(function TermHelp(
  {
    purpose,
    benefit,
    term,
    labels,
    triggerText = "?",
    open: controlledOpen,
    defaultOpen = false,
    onOpenChange,
    className,
    ...props
  },
  ref,
) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = controlledOpen ?? uncontrolledOpen;
  const popoverId = useId();

  const handleOpenChange = (nextOpen: boolean) => {
    if (controlledOpen === undefined) {
      setUncontrolledOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  };

  const purposeLabel = labels?.purpose ?? "Purpose";
  const benefitLabel = labels?.benefit ?? "Benefit";
  const termLabel = labels?.term ?? "Term";
  const ariaPrefix = labels?.triggerAriaPrefix ?? "Glossary help";
  const termPlain = typeof term === "string" ? term : "";
  const accessibleName = termPlain
    ? (labels?.formatTriggerAriaLabel?.(termPlain) ?? `${ariaPrefix}: ${termPlain}`)
    : ariaPrefix;

  return (
    <span {...props} className={cx("ui-term-help", className)}>
      <HeadlessPopover.Root modal={false} onOpenChange={handleOpenChange} open={open}>
        <HeadlessPopover.Trigger
          ref={ref}
          aria-controls={open ? popoverId : undefined}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={accessibleName}
          className="ui-term-help__trigger"
          nativeButton
          onClick={(event) => event.stopPropagation()}
          type="button"
        >
          {triggerText}
        </HeadlessPopover.Trigger>
        <HeadlessPopover.Portal>
          <HeadlessPopover.Positioner
            align="start"
            className="ui-term-help__positioner"
            collisionPadding={8}
            side="bottom"
            sideOffset={6}
          >
            <HeadlessPopover.Popup
              aria-label={accessibleName}
              className="ui-term-help__popover"
              id={popoverId}
              initialFocus={false}
              onClick={(event) => event.stopPropagation()}
              role="dialog"
            >
              <dl className="ui-term-help__list">
                <div className="ui-term-help__row">
                  <dt className="ui-term-help__label">{purposeLabel}</dt>
                  <dd className="ui-term-help__value">{purpose}</dd>
                </div>
                <div className="ui-term-help__row">
                  <dt className="ui-term-help__label">{benefitLabel}</dt>
                  <dd className="ui-term-help__value">{benefit}</dd>
                </div>
                <div className="ui-term-help__row ui-term-help__term">
                  <dt className="ui-term-help__label">{termLabel}</dt>
                  <dd className="ui-term-help__value">{term}</dd>
                </div>
              </dl>
            </HeadlessPopover.Popup>
          </HeadlessPopover.Positioner>
        </HeadlessPopover.Portal>
      </HeadlessPopover.Root>
    </span>
  );
});
