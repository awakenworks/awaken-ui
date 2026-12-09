import { useEffect, useId, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../internal/cx.js";

export type TermHelpLabels = {
  readonly purpose?: string;
  readonly benefit?: string;
  readonly term?: string;
  readonly triggerAriaPrefix?: string;
};

export type TermHelpProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  readonly purpose: ReactNode;
  readonly benefit: ReactNode;
  readonly term: ReactNode;
  readonly labels?: TermHelpLabels;
  readonly triggerText?: string;
  readonly defaultOpen?: boolean;
};

/**
 * Lightweight 14px `?` glossary trigger backed by a strict 3-part popover
 * (Purpose / Benefit / Technical Term) to eliminate static wall-of-text bloat.
 */
export function TermHelp({
  purpose,
  benefit,
  term,
  labels,
  triggerText = "?",
  defaultOpen = false,
  className,
  ...props
}: TermHelpProps) {
  const [open, setOpen] = useState(defaultOpen);
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const popoverId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const purposeLabel = labels?.purpose ?? "Purpose";
  const benefitLabel = labels?.benefit ?? "Benefit";
  const termLabel = labels?.term ?? "Term";
  const ariaPrefix = labels?.triggerAriaPrefix ?? "Glossary help";
  const termPlain = typeof term === "string" ? term : "";

  return (
    <span {...props} ref={rootRef} className={cx("ui-term-help", className)}>
      <button
        type="button"
        className="ui-term-help__trigger"
        aria-expanded={open}
        aria-controls={popoverId}
        aria-label={termPlain ? `${ariaPrefix}: ${termPlain}` : ariaPrefix}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((prev) => !prev);
        }}
      >
        {triggerText}
      </button>
      {open ? (
        <span
          id={popoverId}
          role="tooltip"
          className="ui-term-help__popover"
          onClick={(event) => event.stopPropagation()}
        >
          <span className="ui-term-help__row">
            <strong>{purposeLabel}: </strong>
            {purpose}
          </span>
          <span className="ui-term-help__row">
            <strong>{benefitLabel}: </strong>
            {benefit}
          </span>
          <span className="ui-term-help__row ui-term-help__term">
            <strong>{termLabel}: </strong>
            {term}
          </span>
        </span>
      ) : null}
    </span>
  );
}
