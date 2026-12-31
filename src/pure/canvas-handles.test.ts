import { describe, expect, it } from "vitest";
import {
  computePointsBounds,
  computePolygonMidpoints,
  getBoundsHandles,
  resizeBoundsFromHandle,
  snapCanvasPoint,
} from "./canvas-handles.js";
import { canvasToScreenPoint, screenToCanvasPoint } from "./canvas-viewport.js";

describe("pure canvas-handles & coordinate conversion", () => {
  it("round-trips screen and canvas coordinates under arbitrary pan and zoom", () => {
    const transform = { x: 40, y: -20, zoom: 2 };
    const world = screenToCanvasPoint({ x: 140, y: 80 }, transform);
    expect(world).toEqual({ x: 50, y: 50 });
    expect(canvasToScreenPoint(world, transform)).toEqual({ x: 140, y: 80 });
  });

  it("computes all 8 perimeter handles, midpoints, and point bounds", () => {
    const bounds = { x: 10, y: 20, width: 100, height: 60 };
    const handles = getBoundsHandles(bounds);
    expect(handles).toHaveLength(8);
    expect(handles.find((h) => h.handle === "nw")).toEqual({ handle: "nw", x: 10, y: 20 });
    expect(handles.find((h) => h.handle === "se")).toEqual({ handle: "se", x: 110, y: 80 });

    const pts = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 50 },
    ];
    expect(computePolygonMidpoints(pts, false)).toEqual([
      { x: 50, y: 0 },
      { x: 100, y: 25 },
    ]);
    expect(computePolygonMidpoints(pts, true)).toHaveLength(3);
    expect(computePointsBounds(pts)).toEqual({ x: 0, y: 0, width: 100, height: 50 });
    expect(computePointsBounds([])).toBeNull();
  });

  it("resizes bounds with opposite-edge anchoring, minimum clamps, Shift ratio lock, and Alt center mode", () => {
    const base = { x: 100, y: 100, width: 200, height: 100 };

    // SE drag grows right/bottom while pinning top-left
    expect(resizeBoundsFromHandle(base, "se", { x: 40, y: 25 })).toEqual({
      x: 100,
      y: 100,
      width: 240,
      height: 125,
    });

    // NW drag shrinks from top-left and clamps at minWidth/minHeight while pinning SE corner
    expect(
      resizeBoundsFromHandle(base, "nw", { x: 250, y: 250 }, { minWidth: 20, minHeight: 10 }),
    ).toEqual({
      x: 280,
      y: 190,
      width: 20,
      height: 10,
    });

    // Aspect-ratio lock (2:1) on SE corner
    const locked = resizeBoundsFromHandle(
      base,
      "se",
      { x: 100, y: 10 },
      { preserveAspectRatio: true },
    );
    expect(locked.width).toBeCloseTo(300, 5);
    expect(locked.height).toBeCloseTo(150, 5);
    expect(locked.x).toBe(100);
    expect(locked.y).toBe(100);

    // Center-symmetric resize (Alt)
    const centered = resizeBoundsFromHandle(base, "e", { x: 20, y: 0 }, { fromCenter: true });
    expect(centered).toEqual({ x: 80, y: 100, width: 240, height: 100 });
  });

  it("snaps with priority target > guide > grid", () => {
    const targetHit = snapCanvasPoint(
      { x: 103, y: 52 },
      {
        targets: [{ id: "anchor-1", x: 100, y: 50 }],
        guideXs: [105],
        gridSize: 10,
        threshold: 8,
      },
    );
    expect(targetHit).toEqual({
      point: { x: 100, y: 50 },
      snappedX: true,
      snappedY: true,
      guideX: 100,
      guideY: 50,
      targetId: "anchor-1",
    });

    const guideAndGrid = snapCanvasPoint(
      { x: 104, y: 47 },
      { guideXs: [100], gridSize: 10, threshold: 6 },
    );
    expect(guideAndGrid).toEqual({
      point: { x: 100, y: 50 },
      snappedX: true,
      snappedY: true,
      guideX: 100,
    });
  });
});
