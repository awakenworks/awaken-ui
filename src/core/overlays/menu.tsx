import type { HTMLAttributes, ReactElement, ReactNode, Ref } from "react";
import { Check, ChevronRight, Circle } from "../../icons/index.js";
import { cx } from "../../internal/cx.js";
import { HeadlessContextMenu, HeadlessMenu } from "../../internal/headless/menu.js";

export type MenuSide = "top" | "bottom" | "left" | "right";
export type MenuAlign = "start" | "center" | "end";

export interface DropdownMenuProps {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
  readonly modal?: boolean | undefined;
  readonly children: ReactNode;
}

/**
 * Full WAI-ARIA dropdown menu backed by private Base UI Menu.
 * Supports keyboard arrows, Home/End, typeahead, disabled skipping, checkbox/radio
 * items, groups, separators, and nested submenus.
 *
 * - **When to use**: action menus, row quick-menus, account/profile menus.
 * - **Instead use `ContextMenu`** for right-click / context-triggered menus.
 * - **Instead use `Combobox` / `SelectField`** for form value selection.
 */
export function DropdownMenu({
  open,
  defaultOpen,
  onOpenChange,
  modal = false,
  children,
}: DropdownMenuProps) {
  return (
    <HeadlessMenu.Root
      {...(open !== undefined ? { open } : {})}
      {...(defaultOpen !== undefined ? { defaultOpen } : {})}
      {...(onOpenChange ? { onOpenChange: (next) => onOpenChange(next) } : {})}
      modal={modal}
    >
      {children}
    </HeadlessMenu.Root>
  );
}

export interface DropdownMenuTriggerProps {
  readonly children: ReactElement;
  readonly disabled?: boolean | undefined;
}

export function DropdownMenuTrigger({ children, disabled }: DropdownMenuTriggerProps) {
  return (
    <HeadlessMenu.Trigger
      {...(disabled !== undefined ? { disabled } : {})}
      nativeButton
      render={children}
    />
  );
}

export interface DropdownMenuContentProps extends HTMLAttributes<HTMLDivElement> {
  readonly side?: MenuSide | undefined;
  readonly align?: MenuAlign | undefined;
  readonly sideOffset?: number | undefined;
  readonly ref?: Ref<HTMLDivElement> | undefined;
}

export function DropdownMenuContent({
  side = "bottom",
  align = "start",
  sideOffset = 6,
  className,
  children,
  ref,
  ...props
}: DropdownMenuContentProps) {
  return (
    <HeadlessMenu.Portal>
      <HeadlessMenu.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        className="ui-menu__positioner"
      >
        <HeadlessMenu.Popup
          {...props}
          ref={ref}
          className={cx("ui-menu", className)}
        >
          {children}
        </HeadlessMenu.Popup>
      </HeadlessMenu.Positioner>
    </HeadlessMenu.Portal>
  );
}

export interface DropdownMenuItemProps extends Omit<HTMLAttributes<HTMLDivElement>, "onSelect"> {
  readonly disabled?: boolean | undefined;
  readonly closeOnClick?: boolean | undefined;
  readonly tone?: "default" | "danger" | undefined;
  readonly icon?: ReactNode | undefined;
  readonly shortcut?: string | undefined;
  readonly onSelect?: (() => void) | undefined;
  readonly ref?: Ref<HTMLDivElement> | undefined;
}

export function DropdownMenuItem({
  disabled,
  closeOnClick = true,
  tone = "default",
  icon,
  shortcut,
  onSelect,
  onClick,
  className,
  children,
  ref,
  ...props
}: DropdownMenuItemProps) {
  return (
    <HeadlessMenu.Item
      {...props}
      ref={ref}
      {...(disabled !== undefined ? { disabled } : {})}
      closeOnClick={closeOnClick}
      className={cx("ui-menu__item", className)}
      data-tone={tone}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && !disabled) {
          onSelect?.();
        }
      }}
    >
      {icon !== undefined ? <span className="ui-menu__icon" aria-hidden="true">{icon}</span> : null}
      <span className="ui-menu__label">{children}</span>
      {shortcut ? <kbd className="ui-menu__shortcut">{shortcut}</kbd> : null}
    </HeadlessMenu.Item>
  );
}

export interface DropdownMenuCheckboxItemProps extends HTMLAttributes<HTMLDivElement> {
  readonly checked?: boolean | undefined;
  readonly defaultChecked?: boolean | undefined;
  readonly onCheckedChange?: ((checked: boolean) => void) | undefined;
  readonly disabled?: boolean | undefined;
  readonly closeOnClick?: boolean | undefined;
  readonly shortcut?: string | undefined;
  readonly ref?: Ref<HTMLDivElement> | undefined;
}

export function DropdownMenuCheckboxItem({
  checked,
  defaultChecked,
  onCheckedChange,
  disabled,
  closeOnClick = false,
  shortcut,
  className,
  children,
  ref,
  ...props
}: DropdownMenuCheckboxItemProps) {
  return (
    <HeadlessMenu.CheckboxItem
      {...props}
      ref={ref}
      {...(checked !== undefined ? { checked } : {})}
      {...(defaultChecked !== undefined ? { defaultChecked } : {})}
      {...(onCheckedChange ? { onCheckedChange: (next) => onCheckedChange(next) } : {})}
      {...(disabled !== undefined ? { disabled } : {})}
      closeOnClick={closeOnClick}
      className={cx("ui-menu__item", "ui-menu__item--selectable", className)}
    >
      <span className="ui-menu__indicator" aria-hidden="true">
        <HeadlessMenu.CheckboxItemIndicator>
          <Check size={14} aria-hidden="true" />
        </HeadlessMenu.CheckboxItemIndicator>
      </span>
      <span className="ui-menu__label">{children}</span>
      {shortcut ? <kbd className="ui-menu__shortcut">{shortcut}</kbd> : null}
    </HeadlessMenu.CheckboxItem>
  );
}

export interface DropdownMenuRadioGroupProps {
  readonly value?: string | undefined;
  readonly defaultValue?: string | undefined;
  readonly onValueChange?: ((value: string) => void) | undefined;
  readonly disabled?: boolean | undefined;
  readonly children: ReactNode;
}

export function DropdownMenuRadioGroup({
  value,
  defaultValue,
  onValueChange,
  disabled,
  children,
}: DropdownMenuRadioGroupProps) {
  return (
    <HeadlessMenu.RadioGroup
      {...(value !== undefined ? { value } : {})}
      {...(defaultValue !== undefined ? { defaultValue } : {})}
      {...(onValueChange ? { onValueChange: (next) => onValueChange(String(next)) } : {})}
      {...(disabled !== undefined ? { disabled } : {})}
    >
      {children}
    </HeadlessMenu.RadioGroup>
  );
}

export interface DropdownMenuRadioItemProps extends HTMLAttributes<HTMLDivElement> {
  readonly value: string;
  readonly disabled?: boolean | undefined;
  readonly closeOnClick?: boolean | undefined;
  readonly ref?: Ref<HTMLDivElement> | undefined;
}

export function DropdownMenuRadioItem({
  value,
  disabled,
  closeOnClick = true,
  className,
  children,
  ref,
  ...props
}: DropdownMenuRadioItemProps) {
  return (
    <HeadlessMenu.RadioItem
      {...props}
      ref={ref}
      value={value}
      {...(disabled !== undefined ? { disabled } : {})}
      closeOnClick={closeOnClick}
      className={cx("ui-menu__item", "ui-menu__item--selectable", className)}
    >
      <span className="ui-menu__indicator" aria-hidden="true">
        <HeadlessMenu.RadioItemIndicator>
          <Circle size={8} fill="currentColor" aria-hidden="true" />
        </HeadlessMenu.RadioItemIndicator>
      </span>
      <span className="ui-menu__label">{children}</span>
    </HeadlessMenu.RadioItem>
  );
}

export function DropdownMenuGroup({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <HeadlessMenu.Group {...props} className={cx("ui-menu__group", className)}>
      {children}
    </HeadlessMenu.Group>
  );
}

export function DropdownMenuLabel({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <HeadlessMenu.GroupLabel {...props} className={cx("ui-menu__group-label", className)}>
      {children}
    </HeadlessMenu.GroupLabel>
  );
}

export function DropdownMenuSeparator({ className }: { readonly className?: string | undefined }) {
  return <HeadlessMenu.Separator className={cx("ui-menu__separator", className)} />;
}

export interface DropdownMenuSubProps {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
  readonly children: ReactNode;
}

export function DropdownMenuSub({ open, defaultOpen, onOpenChange, children }: DropdownMenuSubProps) {
  return (
    <HeadlessMenu.SubmenuRoot
      {...(open !== undefined ? { open } : {})}
      {...(defaultOpen !== undefined ? { defaultOpen } : {})}
      {...(onOpenChange ? { onOpenChange: (next) => onOpenChange(next) } : {})}
    >
      {children}
    </HeadlessMenu.SubmenuRoot>
  );
}

export interface DropdownMenuSubTriggerProps extends HTMLAttributes<HTMLDivElement> {
  readonly disabled?: boolean | undefined;
  readonly icon?: ReactNode | undefined;
  readonly ref?: Ref<HTMLDivElement> | undefined;
}

export function DropdownMenuSubTrigger({
  disabled,
  icon,
  className,
  children,
  ref,
  ...props
}: DropdownMenuSubTriggerProps) {
  return (
    <HeadlessMenu.SubmenuTrigger
      {...props}
      ref={ref}
      {...(disabled !== undefined ? { disabled } : {})}
      className={cx("ui-menu__item", "ui-menu__sub-trigger", className)}
    >
      {icon !== undefined ? <span className="ui-menu__icon" aria-hidden="true">{icon}</span> : null}
      <span className="ui-menu__label">{children}</span>
      <ChevronRight className="ui-menu__sub-chevron" size={14} aria-hidden="true" />
    </HeadlessMenu.SubmenuTrigger>
  );
}

export function DropdownMenuSubContent({
  sideOffset = 4,
  className,
  children,
  ref,
  ...props
}: Omit<DropdownMenuContentProps, "side" | "align">) {
  return (
    <HeadlessMenu.Portal>
      <HeadlessMenu.Positioner
        sideOffset={sideOffset}
        className="ui-menu__positioner"
      >
        <HeadlessMenu.Popup
          {...props}
          ref={ref}
          className={cx("ui-menu", className)}
        >
          {children}
        </HeadlessMenu.Popup>
      </HeadlessMenu.Positioner>
    </HeadlessMenu.Portal>
  );
}

export interface ContextMenuProps {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
  readonly children: ReactNode;
}

/**
 * Right-click / context-triggered WAI-ARIA menu backed by private Base UI ContextMenu.
 * Composes `DropdownMenuItem`, `DropdownMenuCheckboxItem`, `DropdownMenuRadioGroup`,
 * `DropdownMenuGroup`, `DropdownMenuSeparator`, and `DropdownMenuSub` inside `ContextMenuContent`.
 */
export function ContextMenu({ open, defaultOpen, onOpenChange, children }: ContextMenuProps) {
  return (
    <HeadlessContextMenu.Root
      {...(open !== undefined ? { open } : {})}
      {...(defaultOpen !== undefined ? { defaultOpen } : {})}
      {...(onOpenChange ? { onOpenChange: (next) => onOpenChange(next) } : {})}
    >
      {children}
    </HeadlessContextMenu.Root>
  );
}

export interface ContextMenuTriggerProps extends HTMLAttributes<HTMLDivElement> {
  readonly disabled?: boolean | undefined;
  readonly ref?: Ref<HTMLDivElement> | undefined;
}

export function ContextMenuTrigger({
  disabled,
  className,
  children,
  ref,
  ...props
}: ContextMenuTriggerProps) {
  return (
    <HeadlessContextMenu.Trigger
      {...props}
      ref={ref}
      {...(disabled !== undefined ? { disabled } : {})}
      className={cx("ui-context-menu__trigger", className)}
    >
      {children}
    </HeadlessContextMenu.Trigger>
  );
}

export function ContextMenuContent({
  className,
  children,
  ref,
  ...props
}: HTMLAttributes<HTMLDivElement> & { readonly ref?: Ref<HTMLDivElement> | undefined }) {
  return (
    <HeadlessContextMenu.Portal>
      <HeadlessContextMenu.Positioner className="ui-menu__positioner">
        <HeadlessContextMenu.Popup
          {...props}
          ref={ref}
          className={cx("ui-menu", className)}
        >
          {children}
        </HeadlessContextMenu.Popup>
      </HeadlessContextMenu.Positioner>
    </HeadlessContextMenu.Portal>
  );
}
