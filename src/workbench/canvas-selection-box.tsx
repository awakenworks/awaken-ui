import {
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { cx } from "../internal/cx.js";
import {
  ALL_CANVAS_RESIZE_HANDLES,
  resizeBoundsFromHandle,
  type CanvasResizeHandle,
} from "../pure/canvas-handles.js";
import type { CanvasBounds } from "../pure/canvas-viewport.js";

export interface CanvasSelectionBoxProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
  readonly bounds: CanvasBounds;
  /** Current viewport zoom scale so pointer drag deltas map 1:1 to canvas units. Defaults to `1`. */
  readonly zoom?: number | undefined;
  /** Called continuously during move/resize drags and keyboard nudges. */
  readonly onChange: (next: CanvasBounds) => void;
  /** Called once when a drag gesture finishes or a keyboard nudge completes (pairs with `useHistoryStack`). */
  readonly onCommit?: ((finalBounds: CanvasBounds) => void) | undefined;
  readonly minWidth?: number | undefined;
  readonly minHeight?: number | undefined;
  /** Optional snap grid step in canvas units. */
  readonly gridSize?: number | undefined;
  /** Arrow-key nudge step in canvas units. Defaults to `1`. */
  readonly nudgeStep?: number | undefined;
  /** Shift+Arrow nudge step in canvas units. Defaults to `10`. */
  readonly largeNudgeStep?: number | undefined;
  readonly handles?: readonly CanvasResizeHandle[] | undefined;
  readonly disabled?: boolean | undefined;
  /** Accessible name for the selection frame. Defaults to `"Selection bounds"`. */
  readonly label?: string | undefined;
  readonly children?: ReactNode | undefined;
}

interface DragSession {
  readonly mode: "move" | CanvasResizeHandle;
  readonly startClientX: number;
  readonly startClientY: number;
  readonly startBounds: CanvasBounds;
  lastBounds: CanvasBounds;
}

function snapCoord(value: number, gridSize: number | undefined): number {
  if (!gridSize || !Number.isFinite(gridSize) || gridSize <= 0) return value;
  return Math.round(value / gridSize) * gridSize;
}

/**
 * Product-neutral Photoshop/Figma-style 2D selection frame with 8 perimeter
 * resize handles, pointer move/resize with `Shift` aspect-ratio lock & `Alt`
 * center-symmetric scaling, optional grid snapping, and arrow-key nudging.
 *
 * Marks itself `data-canvas-interactive="true"` so dragging handles inside
 * `CanvasViewport` never hijacks stage panning.
 */
export function CanvasSelectionBox({
  bounds,
  zoom = 1,
  onChange,
  onCommit,
  minWidth = 16,
  minHeight = 16,
  gridSize,
  nudgeStep = 1,
  largeNudgeStep = 10,
  handles = ALL_CANVAS_RESIZE_HANDLES,
  disabled = false,
  label = "Selection bounds",
  className,
  style,
  children,
  ...props
}: CanvasSelectionBoxProps) {
  const sessionRef = useRef<DragSession | null>(null);
  const [activeMode, setActiveMode] = useState<"move" | CanvasResizeHandle | null>(null);

  const safeZoom = Number.isFinite(zoom) && zoom > 0 ? zoom : 1;

  const beginDrag = (
    mode: "move" | CanvasResizeHandle,
    event: PointerEvent<HTMLElement>,
  ) => {
    if (disabled || event.button !== 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    sessionRef.current = {
      mode,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startBounds: bounds,
      lastBounds: bounds,
    };
    setActiveMode(mode);
  };

  const updateDrag = (event: PointerEvent<HTMLElement>) => {
    const session = sessionRef.current;
    if (!session) return;
    event.stopPropagation();
    const dx = (event.clientX - session.startClientX) / safeZoom;
    const dy = (event.clientY - session.startClientY) / safeZoom;
    const next: CanvasBounds =
      session.mode === "move"
        ? {
            x: snapCoord(session.startBounds.x + dx, gridSize),
            y: snapCoord(session.startBounds.y + dy, gridSize),
            width: session.startBounds.width,
            height: session.startBounds.height,
          }
        : resizeBoundsFromHandle(session.startBounds, session.mode, { x: dx, y: dy }, {
            minWidth,
            minHeight,
            preserveAspectRatio: event.shiftKey,
            fromCenter: event.altKey,
            gridSize,
          });
    session.lastBounds = next;
    onChange(next);
  };

  const finishDrag = (event: PointerEvent<HTMLElement>) => {
    const session = sessionRef.current;
    if (!session) return;
    event.stopPropagation();
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    const finalBounds = session.lastBounds;
    sessionRef.current = null;
    setActiveMode(null);
    onCommit?.(finalBounds);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const step = event.shiftKey ? largeNudgeStep : nudgeStep;
    let dx = 0;
    let dy = 0;
    if (event.key === "ArrowLeft") dx = -step;
    else if (event.key === "ArrowRight") dx = step;
    else if (event.key === "ArrowUp") dy = -step;
    else if (event.key === "ArrowDown") dy = step;
    else return;

    event.preventDefault();
    event.stopPropagation();
    const next: CanvasBounds = {
      ...bounds,
      x: bounds.x + dx,
      y: bounds.y + dy,
    };
    onChange(next);
    onCommit?.(next);
  };

  return (
    <div
      {...props}
      role="group"
      aria-label={label}
      tabIndex={disabled ? -1 : 0}
      data-canvas-interactive="true"
      data-dragging={activeMode ?? undefined}
      data-disabled={disabled ? "true" : undefined}
      className={cx("ui-canvas-selection", className)}
      style={{
        ...style,
        left: `${bounds.x}px`,
        top: `${bounds.y}px`,
        width: `${bounds.width}px`,
        height: `${bounds.height}px`,
      }}
      onPointerDown={(event) => beginDrag("move", event)}
      onPointerMove={updateDrag}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onKeyDown={handleKeyDown}
    >
      {children}
      {disabled
        ? null
        : handles.map((handle) => (
            <button
              key={handle}
              type="button"
              tabIndex={-1}
              data-canvas-interactive="true"
              data-handle={handle}
              aria-label={`Resize ${handle}`}
              className="ui-canvas-selection__handle"
              onPointerDown={(event) => beginDrag(handle, event)}
              onPointerMove={updateDrag}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
            />
          ))}
    </div>
  );
}
