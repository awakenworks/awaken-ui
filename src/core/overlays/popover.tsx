import {
  useState,
  useRef,
  useCallback,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type MouseEventHandler,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from "react";
import { HeadlessPopover } from "../../internal/headless/popover.js";
import { cx } from "../../internal/cx.js";

export type PopoverRole = "dialog" | "menu" | "listbox";
export type PopoverPlacement =
  | "top"
  | "top-start"
  | "top-end"
  | "bottom"
  | "bottom-start"
  | "bottom-end"
  | "left"
  | "left-start"
  | "left-end"
  | "right"
  | "right-start"
  | "right-end";

export interface PopoverProps {
  readonly children: ReactElement;
  readonly content: ReactNode;
  readonly placement?: PopoverPlacement;
  readonly closeOnContentClick?: boolean;
  readonly "aria-label"?: string;
  readonly role?: PopoverRole;
  readonly className?: string;
  readonly contentClassName?: string;
  readonly contentId?: string;
  readonly rootProps?: Omit<HTMLAttributes<HTMLDivElement>, "children" | "className">;
  readonly closeOnMouseLeave?: boolean;
  readonly portalContainer?: HTMLElement | RefObject<HTMLElement | null> | undefined;
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
}

export type MenuPopoverProps = Omit<PopoverProps, "role" | "aria-label"> & {
  readonly "aria-label": string;
};

export function MenuPopover(props: MenuPopoverProps) {
  return <Popover {...props} role="menu" />;
}

function parsePlacement(placement: PopoverPlacement): {
  readonly side: "top" | "bottom" | "left" | "right";
  readonly align: "start" | "center" | "end";
} {
  const [rawSide, rawAlign] = placement.split("-") as [
    "top" | "bottom" | "left" | "right",
    "start" | "end" | undefined,
  ];
  return {
    side: rawSide,
    align: rawAlign ?? "center",
  };
}

/**
 * Product-neutral anchored surface. Base UI owns positioning, focus,
 * dismissal, and trigger ARIA; this layer adds the shared menu keyboard and
 * close-after-action contracts used across products.
 */
export function Popover({
  children,
  content,
  placement = "bottom-start",
  closeOnContentClick = false,
  "aria-label": ariaLabel,
  role = "dialog",
  className,
  contentClassName,
  contentId,
  rootProps,
  closeOnMouseLeave = false,
  portalContainer,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
}: PopoverProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = (nextOpen: boolean) => {
    if (controlledOpen === undefined) setUncontrolledOpen(nextOpen);
    onOpenChange?.(nextOpen);
  };
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { side, align } = parsePlacement(placement);

  const setPanelRef = useCallback(
    (node: HTMLDivElement | null) => {
      panelRef.current = node;
      if (!node || !open) return;
      if (node.contains(node.ownerDocument.activeElement)) return;
      node
        .querySelector<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        ?.focus();
    },
    [open],
  );

  const handleMouseLeave = (event: MouseEvent<HTMLElement>) => {
    if (!closeOnMouseLeave) return;
    const next = event.relatedTarget;
    if (next instanceof Node && (rootRef.current?.contains(next) || panelRef.current?.contains(next))) {
      return;
    }
    setOpen(false);
  };

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (role === "dialog") return;
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [role="menuitem"]:not([aria-disabled="true"]), [role="option"]:not([aria-disabled="true"])',
      ),
    );
    if (items.length === 0) return;
    event.preventDefault();
    const current = items.indexOf(document.activeElement as HTMLElement);
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? items.length - 1
          : event.key === "ArrowDown"
            ? current < 0
              ? 0
              : (current + 1) % items.length
            : current <= 0
              ? items.length - 1
              : current - 1;
    items[next]?.focus();
  };

  return (
    <HeadlessPopover.Root
      modal="trap-focus"
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) triggerRef.current?.focus();
      }}
      open={open}
    >
      <div
        {...rootProps}
        className={cx("ui-popover", className)}
        onMouseLeave={(event) => {
          rootProps?.onMouseLeave?.(event);
          handleMouseLeave(event);
        }}
        ref={rootRef}
      >
        <HeadlessPopover.Trigger
          aria-haspopup={role}
          ref={triggerRef}
          render={children}
          nativeButton
        />
        <HeadlessPopover.Portal container={portalContainer}>
          <HeadlessPopover.Positioner
            align={align}
            className="ui-popover__positioner"
            side={side}
            sideOffset={8}
          >
            <HeadlessPopover.Popup
              aria-label={ariaLabel}
              className={cx(
                "ui-popover__content",
                `ui-popover__content--${placement}`,
                contentClassName,
              )}
              id={contentId}
              initialFocus
              onClick={
                closeOnContentClick
                  ? (((event) => {
                      const action = (event.target as HTMLElement).closest('button, a[href], [role="menuitem"], [role="option"]');
                      if (!event.defaultPrevented && action && !action.matches(':disabled, [aria-disabled="true"]')) {
                        setOpen(false);
                      }
                    }) as MouseEventHandler<HTMLDivElement>)
                  : undefined
              }
              onKeyDown={onPanelKeyDown}
              onMouseLeave={closeOnMouseLeave ? handleMouseLeave : undefined}
              ref={setPanelRef}
              role={role}
            >
              {content}
            </HeadlessPopover.Popup>
          </HeadlessPopover.Positioner>
        </HeadlessPopover.Portal>
      </div>
    </HeadlessPopover.Root>
  );
}
