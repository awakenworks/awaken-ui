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
});
