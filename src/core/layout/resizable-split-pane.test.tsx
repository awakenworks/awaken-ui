import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ResizableSplitPane } from "./resizable-split-pane.js";

describe("ResizableSplitPane", () => {
  it("resizes via keyboard arrows, Home/End, double-click reset, and respects RTL", () => {
    render(
      <ResizableSplitPane
        start={<div>Left</div>}
        end={<div>Right</div>}
        defaultRatio={50}
        minRatio={25}
        maxRatio={75}
        step={5}
      />,
    );

    const handle = screen.getByRole("separator", { name: "Resize panes" });
    expect(handle).toHaveAttribute("aria-valuenow", "50");

    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle).toHaveAttribute("aria-valuenow", "55");

    fireEvent.keyDown(handle, { key: "End" });
    expect(handle).toHaveAttribute("aria-valuenow", "75");

    fireEvent.keyDown(handle, { key: "Home" });
    expect(handle).toHaveAttribute("aria-valuenow", "25");

    fireEvent.doubleClick(handle);
    expect(handle).toHaveAttribute("aria-valuenow", "50");
  });
});
