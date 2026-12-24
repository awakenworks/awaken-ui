import {
  useCallback,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { cx } from "../../internal/cx.js";
import { readStoredNumber, writeStoredNumber } from "../../internal/storage.js";

export interface ResizableSplitPaneProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  readonly start: ReactNode;
  readonly end: ReactNode;
  readonly orientation?: "horizontal" | "vertical" | undefined;
  /** Controlled start pane percentage (0–100). */
  readonly ratio?: number | undefined;
  /** Initial start pane percentage when uncontrolled (default `50`). */
  readonly defaultRatio?: number | undefined;
  /** Optional `localStorage` key for persisting uncontrolled split ratio across sessions. */
  readonly storageKey?: string | undefined;
  readonly onRatioChange?: ((ratio: number) => void) | undefined;
  readonly minRatio?: number | undefined;
  readonly maxRatio?: number | undefined;
  readonly step?: number | undefined;
  readonly handleLabel?: string | undefined;
  readonly ref?: Ref<HTMLDivElement> | undefined;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value * 10) / 10));
}

function isRtlElement(el: HTMLElement): boolean {
  const dir = el.closest<HTMLElement>("[dir]")?.getAttribute("dir")?.toLowerCase();
  if (dir === "rtl") return true;
  if (dir === "ltr") return false;
  return typeof getComputedStyle === "function" && getComputedStyle(el).direction === "rtl";
}

/**
 * Interactive draggable split pane with an accessible `role="separator"` handle.
 * Supports pointer dragging, RTL-aware keyboard resizing (Arrow keys, Home/End),
 * and double-click reset to `defaultRatio`.
 *
 * - **When to use**: user-resizable multi-pane consoles, code/preview editors, or trace inspectors.
 * - **Instead use `SplitPane`** for static CSS-grid two-column layouts without user dragging.
 */
export function ResizableSplitPane({
  start,
  end,
  orientation = "horizontal",
  ratio: controlledRatio,
  defaultRatio = 50,
  storageKey,
  onRatioChange,
  minRatio = 20,
  maxRatio = 80,
  step = 5,
  handleLabel = "Resize panes",
  className,
  ref,
  ...props
}: ResizableSplitPaneProps) {
  const [uncontrolledRatio, setUncontrolledRatio] = useState(() => {
    const saved = readStoredNumber(storageKey);
    return clamp(saved ?? defaultRatio, minRatio, maxRatio);
  });
  const [dragging, setDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const ratio = clamp(controlledRatio ?? uncontrolledRatio, minRatio, maxRatio);

  const commitRatio = useCallback(
    (next: number) => {
      const clamped = clamp(next, minRatio, maxRatio);
      if (controlledRatio === undefined) {
        setUncontrolledRatio(clamped);
        writeStoredNumber(storageKey, clamped);
      }
      onRatioChange?.(clamped);
    },
    [controlledRatio, maxRatio, minRatio, onRatioChange, storageKey],
  );

  const setContainerRef = useCallback(
    (node: HTMLDivElement | null) => {
      containerRef.current = node;
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
      return undefined;
    },
    [ref],
  );

  const updateFromPointer = (clientX: number, clientY: number) => {
    const box = containerRef.current?.getBoundingClientRect();
    if (!box) return;
    if (orientation === "horizontal") {
      if (box.width <= 0) return;
      const rtl = containerRef.current ? isRtlElement(containerRef.current) : false;
      const offset = rtl ? box.right - clientX : clientX - box.left;
      commitRatio((offset / box.width) * 100);
    } else {
      if (box.height <= 0) return;
      const offset = clientY - box.top;
      commitRatio((offset / box.height) * 100);
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDragging(true);
    updateFromPointer(event.clientX, event.clientY);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromPointer(event.clientX, event.clientY);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    setDragging(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const rtl = orientation === "horizontal" && isRtlElement(event.currentTarget);
    const incKey = orientation === "horizontal" ? (rtl ? "ArrowLeft" : "ArrowRight") : "ArrowDown";
    const decKey = orientation === "horizontal" ? (rtl ? "ArrowRight" : "ArrowLeft") : "ArrowUp";
    if (event.key === incKey) {
      event.preventDefault();
      commitRatio(ratio + step);
    } else if (event.key === decKey) {
      event.preventDefault();
      commitRatio(ratio - step);
    } else if (event.key === "Home") {
      event.preventDefault();
      commitRatio(minRatio);
    } else if (event.key === "End") {
      event.preventDefault();
      commitRatio(maxRatio);
    }
  };

  const gridStyle =
    orientation === "horizontal"
      ? { gridTemplateColumns: `minmax(0, ${ratio}%) auto minmax(0, ${100 - ratio}%)` }
      : { gridTemplateRows: `minmax(0, ${ratio}%) auto minmax(0, ${100 - ratio}%)` };

  return (
    <div
      {...props}
      ref={setContainerRef}
      className={cx("ui-resizable-split", className)}
      data-orientation={orientation}
      data-dragging={dragging ? "true" : undefined}
      style={{ ...gridStyle, ...props.style }}
    >
      <div className="ui-resizable-split__pane">{start}</div>
      <div
        role="separator"
        tabIndex={0}
        aria-label={handleLabel}
        aria-orientation={orientation === "horizontal" ? "vertical" : "horizontal"}
        aria-valuemin={minRatio}
        aria-valuemax={maxRatio}
        aria-valuenow={Math.round(ratio)}
        className="ui-resizable-split__handle"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        onDoubleClick={() => commitRatio(defaultRatio)}
      />
      <div className="ui-resizable-split__pane">{end}</div>
    </div>
  );
}
