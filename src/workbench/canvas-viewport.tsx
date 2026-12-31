import {
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
  type WheelEvent,
} from "react";
import { Button } from "../core/primitives/button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import { useCanvasViewport, type CanvasBounds, type CanvasTransform } from "../headless/canvas-viewport.js";
import { Maximize2, Minimize2, Plus, RotateCcw } from "../icons/index.js";
import { cx } from "../internal/cx.js";

export type { CanvasBounds, CanvasTransform } from "../headless/canvas-viewport.js";

export interface CanvasViewportLabels {
  readonly regionLabel?: string | undefined;
  readonly zoomIn?: string | undefined;
  readonly zoomOut?: string | undefined;
  readonly resetView?: string | undefined;
  readonly fitView?: string | undefined;
}

export interface CanvasViewportProps extends HTMLAttributes<HTMLDivElement> {
  readonly transform?: CanvasTransform | undefined;
  readonly defaultTransform?: CanvasTransform | undefined;
  readonly onTransformChange?: ((next: CanvasTransform) => void) | undefined;
  readonly minZoom?: number | undefined;
  readonly maxZoom?: number | undefined;
  readonly zoomStep?: number | undefined;
  readonly grid?: "dots" | "blueprint" | "none" | undefined;
  /** Optional content bounds enabling the Fit-to-view toolbar button. */
  readonly contentBounds?: CanvasBounds | undefined;
  /** Require Ctrl/Meta while wheel-zooming (default `true` so page scroll is not hijacked). */
  readonly wheelZoomRequiresModifier?: boolean | undefined;
  readonly showToolbar?: boolean | undefined;
  readonly toolbarExtra?: ReactNode | undefined;
  readonly overlay?: ReactNode | undefined;
  readonly labels?: CanvasViewportLabels | undefined;
  readonly ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * Product-neutral interactive pan/zoom canvas shell for SVG graphs, workflow maps,
 * entity topologies, and tactical/node editors without coupling to any graph engine.
 *
 * - **When to use**: interactive zoomable/pannable surfaces with floating zoom controls and grid background.
 * - **Compose with `ArtifactCanvasDock`** and **`CopilotDock`** for full multi-pane authoring workbenches.
 */
export function CanvasViewport({
  transform: controlledTransform,
  defaultTransform,
  onTransformChange,
  minZoom = 0.25,
  maxZoom = 3,
  zoomStep = 0.2,
  grid = "dots",
  contentBounds,
  wheelZoomRequiresModifier = true,
  showToolbar = true,
  toolbarExtra,
  overlay,
  labels,
  className,
  children,
  ref,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onWheel,
  onKeyDown,
  ...props
}: CanvasViewportProps) {
  const uiLabels = useUiLabels();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragOrigin = useRef<{ readonly x: number; readonly y: number } | null>(null);
  const [panning, setPanning] = useState(false);

  const viewport = useCanvasViewport({
    transform: controlledTransform,
    defaultTransform,
    onTransformChange,
    minZoom,
    maxZoom,
    zoomStep,
  });

  const getViewportCenter = () => {
    const rect = stageRef.current?.getBoundingClientRect();
    return {
      x: rect ? rect.width / 2 : 0,
      y: rect ? rect.height / 2 : 0,
    };
  };

  const setStageRef = (node: HTMLDivElement | null) => {
    stageRef.current = node;
    if (typeof ref === "function") return ref(node);
    if (ref) ref.current = node;
    return undefined;
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(event);
    if (event.defaultPrevented || event.button !== 0) return;
    if (
      event.target instanceof Element
      && event.target.closest('button, a, input, select, textarea, [data-canvas-interactive="true"]')
    ) {
      return;
    }
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragOrigin.current = { x: event.clientX, y: event.clientY };
    setPanning(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event);
    if (!dragOrigin.current) return;
    const dx = event.clientX - dragOrigin.current.x;
    const dy = event.clientY - dragOrigin.current.y;
    dragOrigin.current = { x: event.clientX, y: event.clientY };
    viewport.panBy(dx, dy);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    onPointerUp?.(event);
    if (!dragOrigin.current) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    dragOrigin.current = null;
    setPanning(false);
  };

  const handlePointerCancel = (event: PointerEvent<HTMLDivElement>) => {
    onPointerCancel?.(event);
    if (!dragOrigin.current) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    dragOrigin.current = null;
    setPanning(false);
  };

  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    onWheel?.(event);
    if (event.defaultPrevented) return;
    if (wheelZoomRequiresModifier && !event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const rect = stageRef.current?.getBoundingClientRect();
    const anchorX = rect ? event.clientX - rect.left : 0;
    const anchorY = rect ? event.clientY - rect.top : 0;
    const factor = event.deltaY < 0 ? 1 + zoomStep : 1 / (1 + zoomStep);
    viewport.zoomTo(viewport.transform.zoom * factor, anchorX, anchorY);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.target !== event.currentTarget) return;
    const center = getViewportCenter();
    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      viewport.zoomIn(center.x, center.y);
    } else if (event.key === "-") {
      event.preventDefault();
      viewport.zoomOut(center.x, center.y);
    } else if (event.key === "0") {
      event.preventDefault();
      viewport.reset();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      viewport.panBy(0, 32);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      viewport.panBy(0, -32);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      viewport.panBy(32, 0);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      viewport.panBy(-32, 0);
    }
  };

  const handleFit = () => {
    if (!contentBounds || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    viewport.fitBounds({ width: rect.width || 640, height: rect.height || 400 }, contentBounds);
  };

  const zoomPct = `${Math.round(viewport.transform.zoom * 100)}%`;

  const cvLabels = uiLabels.canvasViewport;
  const regionAria = labels?.regionLabel ?? cvLabels?.regionLabel ?? "Interactive canvas";

  return (
    <div
      {...props}
      ref={setStageRef}
      role="region"
      aria-label={regionAria}
      tabIndex={0}
      className={cx("ui-canvas-viewport", className)}
      data-grid={grid}
      data-panning={panning ? "true" : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onWheel={handleWheel}
      onKeyDown={handleKeyDown}
    >
      <div
        className="ui-canvas-viewport__stage"
        style={{
          transform: `translate3d(${viewport.transform.x}px, ${viewport.transform.y}px, 0) scale(${viewport.transform.zoom})`,
        }}
      >
        {children}
      </div>
      {overlay}
      {showToolbar ? (
        <div className="ui-canvas-viewport__toolbar" role="toolbar" aria-label={labels?.regionLabel ?? cvLabels?.regionLabel ?? "Canvas controls"}>
          <Button
            type="button"
            size="sm"
            variant="icon"
            aria-label={labels?.zoomOut ?? cvLabels?.zoomOut ?? "Zoom out"}
            icon={<Minimize2 size={14} />}
            onClick={() => {
              const center = getViewportCenter();
              viewport.zoomOut(center.x, center.y);
            }}
          />
          <output className="ui-canvas-viewport__zoom" aria-live="polite">{zoomPct}</output>
          <Button
            type="button"
            size="sm"
            variant="icon"
            aria-label={labels?.zoomIn ?? cvLabels?.zoomIn ?? "Zoom in"}
            icon={<Plus size={14} />}
            onClick={() => {
              const center = getViewportCenter();
              viewport.zoomIn(center.x, center.y);
            }}
          />
          <Button
            type="button"
            size="sm"
            variant="icon"
            aria-label={labels?.resetView ?? cvLabels?.resetView ?? uiLabels.reset ?? "Reset view"}
            icon={<RotateCcw size={14} />}
            onClick={() => viewport.reset()}
          />
          {contentBounds ? (
            <Button
              type="button"
              size="sm"
              variant="icon"
              aria-label={labels?.fitView ?? cvLabels?.fitView ?? "Fit to view"}
              icon={<Maximize2 size={14} />}
              onClick={handleFit}
            />
          ) : null}
          {toolbarExtra}
        </div>
      ) : null}
    </div>
  );
}
