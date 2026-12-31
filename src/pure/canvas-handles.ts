import type { CanvasBounds, CanvasPoint } from "./canvas-viewport.js";

export type CanvasResizeHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

export const ALL_CANVAS_RESIZE_HANDLES: readonly CanvasResizeHandle[] = [
  "nw",
  "n",
  "ne",
  "e",
  "se",
  "s",
  "sw",
  "w",
];

export interface CanvasBoundsHandlePosition {
  readonly handle: CanvasResizeHandle;
  readonly x: number;
  readonly y: number;
}

export interface ResizeBoundsOptions {
  readonly minWidth?: number | undefined;
  readonly minHeight?: number | undefined;
  /** Preserve original width/height aspect ratio on corner handles (Shift). */
  readonly preserveAspectRatio?: boolean | undefined;
  /** Resize symmetrically around the original bounding-box center (Alt). */
  readonly fromCenter?: boolean | undefined;
  /** Optional grid step to snap moved edges to. */
  readonly gridSize?: number | undefined;
}

export interface CanvasSnapTarget {
  readonly id: string;
  readonly x: number;
  readonly y: number;
}

export interface CanvasSnapOptions {
  readonly gridSize?: number | undefined;
  readonly targets?: readonly CanvasSnapTarget[] | undefined;
  readonly guideXs?: readonly number[] | undefined;
  readonly guideYs?: readonly number[] | undefined;
  /** Max snap distance in canvas units. Defaults to `8`. */
  readonly threshold?: number | undefined;
}

export interface CanvasSnapResult {
  readonly point: CanvasPoint;
  readonly snappedX: boolean;
  readonly snappedY: boolean;
  readonly guideX?: number | undefined;
  readonly guideY?: number | undefined;
  readonly targetId?: string | undefined;
}

function snapValue(value: number, gridSize: number | undefined): number {
  if (!gridSize || !Number.isFinite(gridSize) || gridSize <= 0) return value;
  return Math.round(value / gridSize) * gridSize;
}

/** Return the 8 standard perimeter resize handle coordinates for `bounds`. */
export function getBoundsHandles(bounds: CanvasBounds): readonly CanvasBoundsHandlePosition[] {
  const x0 = bounds.x;
  const xm = bounds.x + bounds.width / 2;
  const x1 = bounds.x + bounds.width;
  const y0 = bounds.y;
  const ym = bounds.y + bounds.height / 2;
  const y1 = bounds.y + bounds.height;
  return [
    { handle: "nw", x: x0, y: y0 },
    { handle: "n", x: xm, y: y0 },
    { handle: "ne", x: x1, y: y0 },
    { handle: "e", x: x1, y: ym },
    { handle: "se", x: x1, y: y1 },
    { handle: "s", x: xm, y: y1 },
    { handle: "sw", x: x0, y: y1 },
    { handle: "w", x: x0, y: ym },
  ];
}

/**
 * Pure Photoshop/Figma-style bounding-box resize from any of the 8 perimeter
 * handles, with opposite-edge anchoring, minimum dimensions, optional Shift
 * aspect-ratio lock, optional Alt center-symmetric scaling, and grid snapping.
 */
export function resizeBoundsFromHandle(
  bounds: CanvasBounds,
  handle: CanvasResizeHandle,
  delta: CanvasPoint,
  options?: ResizeBoundsOptions,
): CanvasBounds {
  const minW = Math.max(1, options?.minWidth ?? 16);
  const minH = Math.max(1, options?.minHeight ?? 16);
  const grid = options?.gridSize;
  const fromCenter = options?.fromCenter ?? false;
  const hasW = handle.includes("w");
  const hasE = handle.includes("e");
  const hasN = handle.includes("n");
  const hasS = handle.includes("s");

  let left = bounds.x;
  let right = bounds.x + bounds.width;
  let top = bounds.y;
  let bottom = bounds.y + bounds.height;

  const dx = delta.x;
  const dy = delta.y;

  if (hasW) {
    left = snapValue(left + dx, grid);
    if (fromCenter) right = snapValue(right - dx, grid);
  } else if (hasE) {
    right = snapValue(right + dx, grid);
    if (fromCenter) left = snapValue(left - dx, grid);
  }

  if (hasN) {
    top = snapValue(top + dy, grid);
    if (fromCenter) bottom = snapValue(bottom - dy, grid);
  } else if (hasS) {
    bottom = snapValue(bottom + dy, grid);
    if (fromCenter) top = snapValue(top - dy, grid);
  }

  if (right - left < minW) {
    if (fromCenter) {
      const cx = bounds.x + bounds.width / 2;
      left = cx - minW / 2;
      right = cx + minW / 2;
    } else if (hasW) {
      left = right - minW;
    } else {
      right = left + minW;
    }
  }

  if (bottom - top < minH) {
    if (fromCenter) {
      const cy = bounds.y + bounds.height / 2;
      top = cy - minH / 2;
      bottom = cy + minH / 2;
    } else if (hasN) {
      top = bottom - minH;
    } else {
      bottom = top + minH;
    }
  }

  const isCorner = (hasW || hasE) && (hasN || hasS);
  if (options?.preserveAspectRatio && isCorner && bounds.width > 0 && bounds.height > 0) {
    const ratio = bounds.width / bounds.height;
    const rawW = right - left;
    const rawH = bottom - top;
    const scaleW = rawW / bounds.width;
    const scaleH = rawH / bounds.height;
    let nextW = rawW;
    let nextH = rawH;
    if (Math.abs(scaleW - 1) >= Math.abs(scaleH - 1)) {
      nextH = Math.max(minH, nextW / ratio);
      nextW = Math.max(minW, nextH * ratio);
    } else {
      nextW = Math.max(minW, nextH * ratio);
      nextH = Math.max(minH, nextW / ratio);
    }

    if (fromCenter) {
      const cx = bounds.x + bounds.width / 2;
      const cy = bounds.y + bounds.height / 2;
      left = cx - nextW / 2;
      right = cx + nextW / 2;
      top = cy - nextH / 2;
      bottom = cy + nextH / 2;
    } else {
      if (hasW) left = right - nextW;
      else right = left + nextW;
      if (hasN) top = bottom - nextH;
      else bottom = top + nextH;
    }
  }

  return {
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  };
}

/**
 * Snap a 2D canvas point with deterministic priority:
 * 1) nearest point target within `threshold`
 * 2) independent X/Y alignment guides within `threshold`
 * 3) optional uniform grid step (`gridSize`)
 */
export function snapCanvasPoint(
  point: CanvasPoint,
  options: CanvasSnapOptions,
): CanvasSnapResult {
  const threshold = Math.max(0, options.threshold ?? 8);

  if (options.targets && options.targets.length > 0 && threshold > 0) {
    let bestTarget: CanvasSnapTarget | undefined;
    let bestDist = threshold;
    for (const target of options.targets) {
      const dist = Math.hypot(point.x - target.x, point.y - target.y);
      if (dist <= bestDist) {
        bestDist = dist;
        bestTarget = target;
      }
    }
    if (bestTarget) {
      return {
        point: { x: bestTarget.x, y: bestTarget.y },
        snappedX: true,
        snappedY: true,
        guideX: bestTarget.x,
        guideY: bestTarget.y,
        targetId: bestTarget.id,
      };
    }
  }

  let x = point.x;
  let y = point.y;
  let snappedX = false;
  let snappedY = false;
  let guideX: number | undefined;
  let guideY: number | undefined;

  if (options.guideXs && threshold > 0) {
    let bestDx = threshold;
    for (const gx of options.guideXs) {
      const d = Math.abs(point.x - gx);
      if (d <= bestDx) {
        bestDx = d;
        x = gx;
        snappedX = true;
        guideX = gx;
      }
    }
  }

  if (options.guideYs && threshold > 0) {
    let bestDy = threshold;
    for (const gy of options.guideYs) {
      const d = Math.abs(point.y - gy);
      if (d <= bestDy) {
        bestDy = d;
        y = gy;
        snappedY = true;
        guideY = gy;
      }
    }
  }

  if (options.gridSize && Number.isFinite(options.gridSize) && options.gridSize > 0) {
    if (!snappedX) {
      x = snapValue(point.x, options.gridSize);
      snappedX = true;
    }
    if (!snappedY) {
      y = snapValue(point.y, options.gridSize);
      snappedY = true;
    }
  }

  return {
    point: { x, y },
    snappedX,
    snappedY,
    ...(guideX !== undefined ? { guideX } : {}),
    ...(guideY !== undefined ? { guideY } : {}),
  };
}

/** Compute segment midpoints (e.g. for vertex-insertion handles on polylines/polygons). */
export function computePolygonMidpoints(
  points: readonly CanvasPoint[],
  closed = false,
): readonly CanvasPoint[] {
  if (points.length < 2) return [];
  const count = closed ? points.length : points.length - 1;
  const out: CanvasPoint[] = [];
  for (let i = 0; i < count; i += 1) {
    const a = points[i] as CanvasPoint;
    const b = points[(i + 1) % points.length] as CanvasPoint;
    out.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  }
  return out;
}

/** Compute tight bounding box enclosing `points`, or `null` when empty. */
export function computePointsBounds(points: readonly CanvasPoint[]): CanvasBounds | null {
  if (points.length === 0) return null;
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const pt of points) {
    if (pt.x < minX) minX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y > maxY) maxY = pt.y;
  }
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}
