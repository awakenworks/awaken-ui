import { useCallback, useState } from "react";
import {
  DEFAULT_CANVAS_TRANSFORM,
  fitCanvasBounds,
  panCanvasTransform,
  zoomCanvasAroundPoint,
  type CanvasBounds,
  type CanvasTransform,
} from "../pure/canvas-viewport.js";

export type { CanvasBounds, CanvasTransform } from "../pure/canvas-viewport.js";

export interface UseCanvasViewportOptions {
  readonly transform?: CanvasTransform | undefined;
  readonly defaultTransform?: CanvasTransform | undefined;
  readonly onTransformChange?: ((next: CanvasTransform) => void) | undefined;
  readonly minZoom?: number | undefined;
  readonly maxZoom?: number | undefined;
  readonly zoomStep?: number | undefined;
}

export interface UseCanvasViewportResult {
  readonly transform: CanvasTransform;
  readonly setTransform: (next: CanvasTransform) => void;
  readonly panBy: (dx: number, dy: number) => void;
  readonly zoomTo: (nextZoom: number, anchorX?: number, anchorY?: number) => void;
  readonly zoomIn: (anchorX?: number, anchorY?: number) => void;
  readonly zoomOut: (anchorX?: number, anchorY?: number) => void;
  readonly reset: () => void;
  readonly fitBounds: (
    viewport: { readonly width: number; readonly height: number },
    content: CanvasBounds,
    padding?: number,
  ) => void;
}

export function useCanvasViewport({
  transform: controlled,
  defaultTransform = DEFAULT_CANVAS_TRANSFORM,
  onTransformChange,
  minZoom = 0.25,
  maxZoom = 3,
  zoomStep = 0.2,
}: UseCanvasViewportOptions = {}): UseCanvasViewportResult {
  const [uncontrolled, setUncontrolled] = useState<CanvasTransform>(defaultTransform);
  const transform = controlled ?? uncontrolled;

  const setTransform = useCallback(
    (next: CanvasTransform) => {
      if (controlled === undefined) setUncontrolled(next);
      onTransformChange?.(next);
    },
    [controlled, onTransformChange],
  );

  const panBy = useCallback(
    (dx: number, dy: number) => {
      setTransform(panCanvasTransform(transform, dx, dy));
    },
    [setTransform, transform],
  );

  const zoomTo = useCallback(
    (nextZoom: number, anchorX = 0, anchorY = 0) => {
      setTransform(zoomCanvasAroundPoint(transform, nextZoom, anchorX, anchorY, minZoom, maxZoom));
    },
    [maxZoom, minZoom, setTransform, transform],
  );

  const zoomIn = useCallback(
    (anchorX = 0, anchorY = 0) => {
      zoomTo(transform.zoom + zoomStep, anchorX, anchorY);
    },
    [transform.zoom, zoomStep, zoomTo],
  );

  const zoomOut = useCallback(
    (anchorX = 0, anchorY = 0) => {
      zoomTo(transform.zoom - zoomStep, anchorX, anchorY);
    },
    [transform.zoom, zoomStep, zoomTo],
  );

  const reset = useCallback(() => {
    setTransform(defaultTransform);
  }, [defaultTransform, setTransform]);

  const fitBounds = useCallback(
    (
      viewport: { readonly width: number; readonly height: number },
      content: CanvasBounds,
      padding = 32,
    ) => {
      setTransform(fitCanvasBounds(viewport, content, { padding, minZoom, maxZoom }));
    },
    [maxZoom, minZoom, setTransform],
  );

  return { transform, setTransform, panBy, zoomTo, zoomIn, zoomOut, reset, fitBounds };
}
