import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CanvasSelectionBox } from "./canvas-selection-box.js";

describe("CanvasSelectionBox", () => {
  it("moves via body drag, resizes via perimeter handles with zoom scaling, and commits on release", () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();

    render(
      <CanvasSelectionBox
        bounds={{ x: 100, y: 100, width: 200, height: 100 }}
        zoom={2}
        onChange={onChange}
        onCommit={onCommit}
      />,
    );

    const frame = screen.getByRole("group", { name: "Selection bounds" });
    expect(frame).toHaveAttribute("data-canvas-interactive", "true");

    // Drag frame body by 40px client (= 20 canvas units at zoom=2)
    fireEvent.pointerDown(frame, { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: 50, clientY: 30 });
    fireEvent.pointerUp(frame, { pointerId: 1, clientX: 50, clientY: 30 });

    expect(onChange).toHaveBeenLastCalledWith({ x: 120, y: 110, width: 200, height: 100 });
    expect(onCommit).toHaveBeenLastCalledWith({ x: 120, y: 110, width: 200, height: 100 });

    // Drag SE handle by 80px client (= 40 canvas units at zoom=2)
    const seHandle = screen.getByRole("button", { name: "Resize se" });
    fireEvent.pointerDown(seHandle, { button: 0, pointerId: 2, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(seHandle, { pointerId: 2, clientX: 80, clientY: 40 });
    fireEvent.pointerUp(seHandle, { pointerId: 2, clientX: 80, clientY: 40 });

    expect(onChange).toHaveBeenLastCalledWith({ x: 100, y: 100, width: 240, height: 120 });
    expect(onCommit).toHaveBeenLastCalledWith({ x: 100, y: 100, width: 240, height: 120 });
  });

  it("nudges bounds with Arrow and Shift+Arrow keyboard shortcuts", () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();

    render(
      <CanvasSelectionBox
        bounds={{ x: 50, y: 50, width: 100, height: 80 }}
        onChange={onChange}
        onCommit={onCommit}
      />,
    );

    const frame = screen.getByRole("group", { name: "Selection bounds" });
    fireEvent.keyDown(frame, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith({ x: 51, y: 50, width: 100, height: 80 });

    fireEvent.keyDown(frame, { key: "ArrowDown", shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith({ x: 50, y: 60, width: 100, height: 80 });
    expect(onCommit).toHaveBeenCalledTimes(2);
  });
});
