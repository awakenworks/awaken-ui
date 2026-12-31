export interface CanvasPoint {
  readonly x: number;
  readonly y: number;
}

export interface CanvasTransform {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

export interface CanvasBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export const DEFAULT_CANVAS_TRANSFORM: CanvasTransform = {
  x: 0,
  y: 0,
  zoom: 1,
};

export function clampCanvasZoom(zoom: number, minZoom = 0.25, maxZoom = 3): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.min(maxZoom, Math.max(minZoom, Math.round(zoom * 1000) / 1000));
}

export function panCanvasTransform(
  current: CanvasTransform,
  dx: number,
  dy: number,
): CanvasTransform {
  return {
    x: current.x + dx,
    y: current.y + dy,
    zoom: current.zoom,
  };
}

/** Zoom around a viewport-local point `(anchorX, anchorY)` so the point stays anchored under the cursor. */
export function zoomCanvasAroundPoint(
  current: CanvasTransform,
  nextZoom: number,
  anchorX: number,
  anchorY: number,
  minZoom = 0.25,
  maxZoom = 3,
): CanvasTransform {
  const clamped = clampCanvasZoom(nextZoom, minZoom, maxZoom);
  if (clamped === current.zoom) return current;
  const scale = clamped / current.zoom;
  return {
    x: anchorX - (anchorX - current.x) * scale,
    y: anchorY - (anchorY - current.y) * scale,
    zoom: clamped,
  };
}

/** Compute transform that centers and fits `content` bounds inside `viewport` with `padding`. */
export function fitCanvasBounds(
  viewport: { readonly width: number; readonly height: number },
  content: CanvasBounds,
  options?: { readonly padding?: number; readonly minZoom?: number; readonly maxZoom?: number },
): CanvasTransform {
  const padding = options?.padding ?? 32;
  const minZoom = options?.minZoom ?? 0.25;
  const maxZoom = options?.maxZoom ?? 3;
  const availW = Math.max(1, viewport.width - padding * 2);
  const availH = Math.max(1, viewport.height - padding * 2);
  if (content.width <= 0 || content.height <= 0) {
    return DEFAULT_CANVAS_TRANSFORM;
  }
  const zoom = clampCanvasZoom(Math.min(availW / content.width, availH / content.height), minZoom, maxZoom);
  const x = (viewport.width - content.width * zoom) / 2 - content.x * zoom;
  const y = (viewport.height - content.height * zoom) / 2 - content.y * zoom;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, zoom };
}

/** Convert a viewport-local point `(x, y)` into world/canvas coordinates under `transform`. */
export function screenToCanvasPoint(
  point: CanvasPoint,
  transform: CanvasTransform,
): CanvasPoint {
  const zoom = Number.isFinite(transform.zoom) && transform.zoom !== 0 ? transform.zoom : 1;
  return {
    x: (point.x - transform.x) / zoom,
    y: (point.y - transform.y) / zoom,
  };
}

/** Convert a world/canvas coordinate `(x, y)` into viewport-local pixels under `transform`. */
export function canvasToScreenPoint(
  point: CanvasPoint,
  transform: CanvasTransform,
): CanvasPoint {
  return {
    x: point.x * transform.zoom + transform.x,
    y: point.y * transform.zoom + transform.y,
  };
}
