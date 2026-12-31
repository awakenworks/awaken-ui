import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CanvasViewport } from "./canvas-viewport.js";

describe("CanvasViewport", () => {
  it("zooms via toolbar and keyboard shortcuts and resets cleanly", () => {
    render(
      <CanvasViewport contentBounds={{ x: 0, y: 0, width: 400, height: 200 }}>
        <div>Node A</div>
      </CanvasViewport>,
    );

    expect(screen.getByText("100%")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(screen.getByText("120%")).toBeVisible();

    const region = screen.getByRole("region", { name: "Interactive canvas" });
    fireEvent.keyDown(region, { key: "-" });
    expect(screen.getByText("100%")).toBeVisible();

    fireEvent.keyDown(region, { key: "+" });
    expect(screen.getByText("120%")).toBeVisible();

    fireEvent.keyDown(region, { key: "0" });
    expect(screen.getByText("100%")).toBeVisible();
  });

  it("zooms around viewport center on toolbar click so content stays centered", () => {
    let latestTransform = { x: 0, y: 0, zoom: 1 };
    render(
      <CanvasViewport
        onTransformChange={(next) => {
          latestTransform = next;
        }}
      >
        <div>Node A</div>
      </CanvasViewport>,
    );

    const region = screen.getByRole("region", { name: "Interactive canvas" });
    region.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        right: 400,
        bottom: 200,
        width: 400,
        height: 200,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(latestTransform.zoom).toBe(1.2);
    expect(latestTransform.x).toBeCloseTo(-40, 5);
    expect(latestTransform.y).toBeCloseTo(-20, 5);
  });
});
