import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, Ref } from "react";
import { ChevronDown } from "../../icons/index.js";
import { cx } from "../../internal/cx.js";
import { HeadlessAccordion } from "../../internal/headless/accordion.js";

export interface AccordionProps extends HTMLAttributes<HTMLDivElement> {
  readonly multiple?: boolean | undefined;
  readonly value?: readonly string[] | undefined;
  readonly defaultValue?: readonly string[] | undefined;
  readonly onValueChange?: ((value: string[]) => void) | undefined;
  readonly disabled?: boolean | undefined;
  readonly ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * Product-neutral disclosure accordion backed by private Base UI Accordion.
 * Supports single or multiple expanded sections, ArrowUp/ArrowDown/Home/End
 * keyboard navigation, disabled items, and logical RTL layout.
 */
export function Accordion({
  multiple = false,
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  className,
  children,
  ref,
  ...props
}: AccordionProps) {
  return (
    <HeadlessAccordion.Root
      {...props}
      ref={ref}
      multiple={multiple}
      {...(value !== undefined ? { value: [...value] } : {})}
      {...(defaultValue !== undefined ? { defaultValue: [...defaultValue] } : {})}
      {...(onValueChange
        ? { onValueChange: (next) => onValueChange(next.map((item) => String(item))) }
        : {})}
      disabled={disabled}
      className={cx("ui-accordion", className)}
    >
      {children}
    </HeadlessAccordion.Root>
  );
}

export interface AccordionItemProps extends HTMLAttributes<HTMLDivElement> {
  readonly value: string;
  readonly disabled?: boolean | undefined;
  readonly ref?: Ref<HTMLDivElement> | undefined;
}

export function AccordionItem({
  value,
  disabled,
  className,
  children,
  ref,
  ...props
}: AccordionItemProps) {
  return (
    <HeadlessAccordion.Item
      {...props}
      ref={ref}
      value={value}
      {...(disabled !== undefined ? { disabled } : {})}
      className={cx("ui-accordion__item", className)}
    >
      {children}
    </HeadlessAccordion.Item>
  );
}

export interface AccordionTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly meta?: ReactNode | undefined;
  readonly ref?: Ref<HTMLButtonElement> | undefined;
}

export function AccordionTrigger({
  meta,
  className,
  children,
  ref,
  ...props
}: AccordionTriggerProps) {
  return (
    <HeadlessAccordion.Header className="ui-accordion__header">
      <HeadlessAccordion.Trigger
        {...props}
        ref={ref}
        className={cx("ui-accordion__trigger", className)}
      >
        <span className="ui-accordion__title">{children}</span>
        {meta !== undefined ? <span className="ui-accordion__meta">{meta}</span> : null}
        <ChevronDown className="ui-accordion__chevron" size={16} aria-hidden="true" />
      </HeadlessAccordion.Trigger>
    </HeadlessAccordion.Header>
  );
}

export interface AccordionPanelProps extends HTMLAttributes<HTMLDivElement> {
  readonly keepMounted?: boolean | undefined;
  readonly ref?: Ref<HTMLDivElement> | undefined;
}

export function AccordionPanel({
  keepMounted,
  className,
  children,
  ref,
  ...props
}: AccordionPanelProps) {
  return (
    <HeadlessAccordion.Panel
      {...props}
      ref={ref}
      {...(keepMounted !== undefined ? { keepMounted } : {})}
      className={cx("ui-accordion__panel", className)}
    >
      <div className="ui-accordion__body">{children}</div>
    </HeadlessAccordion.Panel>
  );
}
