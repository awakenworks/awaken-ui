import { cloneElement, useEffect, useId, useState, type ReactElement, type ReactNode } from "react";
import { cx } from "../../internal/cx.js";
import { HeadlessTooltip } from "../../internal/headless/tooltip.js";

export type TooltipSide = "top" | "bottom" | "left" | "right";
export type TooltipAlign = "start" | "center" | "end";

export interface TooltipProviderProps {
  readonly children: ReactNode;
  readonly delay?: number | undefined;
  readonly closeDelay?: number | undefined;
  readonly timeout?: number | undefined;
}

export interface TooltipProps {
  readonly content: ReactNode;
  readonly children: ReactElement;
  readonly side?: TooltipSide | undefined;
  readonly align?: TooltipAlign | undefined;
  readonly sideOffset?: number | undefined;
  readonly delay?: number | undefined;
  readonly disabled?: boolean | undefined;
  readonly className?: string | undefined;
}

function isEmptyContent(content: ReactNode): boolean {
  if (content === null || content === undefined || typeof content === "boolean") {
    return true;
  }
  if (typeof content === "string") {
    return content.trim().length === 0;
  }
  return false;
}

/** Shared delay/grouping provider for multiple `Tooltip` instances. */
export function TooltipProvider({
  children,
  delay,
  closeDelay,
  timeout,
}: TooltipProviderProps) {
  return (
    <HeadlessTooltip.Provider
      closeDelay={closeDelay}
      delay={delay}
      timeout={timeout}
    >
      {children}
    </HeadlessTooltip.Provider>
  );
}

/**
 * Product-neutral tooltip primitive backed by Base UI Tooltip.
 * Renders the trigger directly with no popup when `disabled` or `content` is empty.
 */
export function Tooltip({
  content,
  children,
  side = "top",
  align = "center",
  sideOffset = 6,
  delay,
  disabled = false,
  className,
}: TooltipProps) {
  const tooltipId = useId();
  const [open, setOpen] = useState(false);
  const suppressed = disabled || isEmptyContent(content);

  useEffect(() => {
    if (suppressed && open) {
      setOpen(false);
    }
  }, [suppressed, open]);

  if (suppressed) {
    return children;
  }

  const existingDescribedBy = (
    children.props as { readonly "aria-describedby"?: string | undefined } | null
  )?.["aria-describedby"];
  const describedBy = open
    ? [existingDescribedBy, tooltipId].filter(Boolean).join(" ")
    : existingDescribedBy;
  const triggerElement =
    open && existingDescribedBy
      ? cloneElement(children as ReactElement<Record<string, unknown>>, {
          "aria-describedby": describedBy,
        })
      : children;

  return (
    <HeadlessTooltip.Root onOpenChange={setOpen}>
      <HeadlessTooltip.Trigger
        aria-describedby={describedBy}
        delay={delay}
        render={triggerElement}
      />
      <HeadlessTooltip.Portal>
        <HeadlessTooltip.Positioner
          align={align}
          className="ui-tooltip__positioner"
          side={side}
          sideOffset={sideOffset}
        >
          <HeadlessTooltip.Popup
            className={cx("ui-tooltip", className)}
            id={tooltipId}
            role="tooltip"
          >
            {content}
          </HeadlessTooltip.Popup>
        </HeadlessTooltip.Positioner>
      </HeadlessTooltip.Portal>
    </HeadlessTooltip.Root>
  );
}
