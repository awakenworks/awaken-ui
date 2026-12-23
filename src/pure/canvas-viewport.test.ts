import { describe, expect, it } from "vitest";
import {
  clampCanvasZoom,
  fitCanvasBounds,
  panCanvasTransform,
  zoomCanvasAroundPoint,
} from "./canvas-viewport.js";

describe("pure canvas-viewport math", () => {
  it("clamps zoom, pans, zooms around anchor point, and fits bounds", () => {
    expect(clampCanvasZoom(10, 0.25, 3)).toBe(3);
    expect(clampCanvasZoom(0.05, 0.25, 3)).toBe(0.25);
    expect(panCanvasTransform({ x: 10, y: 20, zoom: 1 }, -5, 15)).toEqual({ x: 5, y: 35, zoom: 1 });

    const zoomed = zoomCanvasAroundPoint({ x: 0, y: 0, zoom: 1 }, 2, 100, 50);
    expect(zoomed).toEqual({ x: -100, y: -50, zoom: 2 });

    const fitted = fitCanvasBounds({ width: 800, height: 600 }, { x: 0, y: 0, width: 400, height: 300 }, { padding: 0 });
    expect(fitted.zoom).toBe(2);
    expect(fitted.x).toBe(0);
    expect(fitted.y).toBe(0);
  });
});
