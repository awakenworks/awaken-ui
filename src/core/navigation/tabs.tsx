import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { cx } from "../../internal/cx.js";

export type TabsActivationMode = "automatic" | "manual";
export type TabsOrientation = "horizontal" | "vertical";
export type TabsVariant = "underline" | "segmented" | "pills";
export type TabsProps = HTMLAttributes<HTMLDivElement> & {
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly activationMode?: TabsActivationMode;
  readonly orientation?: TabsOrientation;
  /** Visual recipe for the tab strip: `"underline"` (default), `"segmented"`, or `"pills"`. */
  readonly variant?: TabsVariant | undefined;
  readonly ref?: Ref<HTMLDivElement> | undefined;
};

type TabsContextValue = {
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly activationMode: TabsActivationMode;
  readonly orientation: TabsOrientation;
  readonly id: string;
};

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext() {
  const value = useContext(TabsContext);
  if (!value) throw new Error("Tabs parts must be rendered inside Tabs.");
  return value;
}

function partId(root: string, part: "tab" | "panel", value: string) {
  return `${root}-${part}-${encodeURIComponent(value)}`;
}

function isRtlElement(element: HTMLElement): boolean {
  const dirAncestor = element.closest<HTMLElement>("[dir]");
  const explicitDir = dirAncestor?.getAttribute("dir")?.toLowerCase();
  if (explicitDir === "rtl") return true;
  if (explicitDir === "ltr") return false;
  return typeof getComputedStyle === "function" && getComputedStyle(element).direction === "rtl";
}

export function Tabs({
  value,
  onValueChange,
  activationMode = "automatic",
  orientation = "horizontal",
  variant = "underline",
  className,
  children,
  ref,
  ...props
}: TabsProps) {
  const id = useId();
  const contextValue = useMemo<TabsContextValue>(
    () => ({ value, onValueChange, activationMode, orientation, id }),
    [value, onValueChange, activationMode, orientation, id],
  );
  return (
    <TabsContext.Provider value={contextValue}>
      <div
        {...props}
        ref={ref}
        className={cx("ui-tabs", className)}
        data-orientation={orientation}
        data-variant={variant === "underline" ? undefined : variant}
      >
        {children}
      </div>
    </TabsContext.Provider>
  );
}

export type TabListProps = HTMLAttributes<HTMLDivElement> & {
  readonly ref?: Ref<HTMLDivElement> | undefined;
};

export function TabList({ className, children, ref, ...props }: TabListProps) {
  const { orientation, value } = useTabsContext();
  const listRef = useRef<HTMLDivElement | null>(null);
  const setListRef = (node: HTMLDivElement | null) => {
    listRef.current = node;
    if (typeof ref === "function") return ref(node);
    if (ref) ref.current = node;
    return undefined;
  };
  useEffect(() => {
    const tabs = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>("[role=tab]:not(:disabled)") ?? [],
    );
    if (tabs.length > 0 && !tabs.some((tab) => tab.tabIndex === 0)) {
      tabs[0]?.setAttribute("tabindex", "0");
    }
  }, [value, children]);
  return (
    <div
      ref={setListRef}
      {...props}
      className={cx("ui-tabs__list", className)}
      role="tablist"
      aria-orientation={orientation}
    >
      {children}
    </div>
  );
}

export type TabProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value"> & {
  readonly value: string;
  readonly ref?: Ref<HTMLButtonElement> | undefined;
};

export function Tab({ value, className, disabled, onClick, onKeyDown, ref, ...props }: TabProps) {
  const context = useTabsContext();
  const selected = context.value === value;
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const list = event.currentTarget.closest<HTMLElement>("[role=tablist]");
    if (!list) return;
    const rtl = context.orientation === "horizontal" && isRtlElement(list);
    const forward =
      context.orientation === "horizontal" ? (rtl ? "ArrowLeft" : "ArrowRight") : "ArrowDown";
    const backward =
      context.orientation === "horizontal" ? (rtl ? "ArrowRight" : "ArrowLeft") : "ArrowUp";
    if (![forward, backward, "Home", "End"].includes(event.key)) return;
    const tabs = Array.from(list.querySelectorAll<HTMLButtonElement>("[role=tab]:not(:disabled)"));
    const current = tabs.indexOf(event.currentTarget);
    if (current < 0 || tabs.length === 0) return;
    event.preventDefault();
    const nextIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? tabs.length - 1
          : event.key === forward
            ? (current + 1) % tabs.length
            : (current - 1 + tabs.length) % tabs.length;
    const next = tabs[nextIndex];
    next?.focus();
    if (context.activationMode === "automatic") next?.click();
  };
  return (
    <button
      {...props}
      ref={ref}
      type="button"
      role="tab"
      id={partId(context.id, "tab", value)}
      aria-controls={partId(context.id, "panel", value)}
      aria-selected={selected}
      disabled={disabled}
      tabIndex={selected && !disabled ? 0 : -1}
      className={cx("ui-tabs__tab", className)}
      onKeyDown={handleKeyDown}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) context.onValueChange(value);
      }}
    />
  );
}

export type TabPanelProps = HTMLAttributes<HTMLDivElement> & {
  readonly value: string;
  readonly children?: ReactNode;
  readonly ref?: Ref<HTMLDivElement> | undefined;
};

export function TabPanel({ value, className, ref, ...props }: TabPanelProps) {
  const context = useTabsContext();
  const selected = context.value === value;
  return (
    <div
      {...props}
      ref={ref}
      role="tabpanel"
      id={partId(context.id, "panel", value)}
      aria-labelledby={partId(context.id, "tab", value)}
      className={cx("ui-tabs__panel", className)}
      hidden={!selected}
      tabIndex={0}
    />
  );
}
