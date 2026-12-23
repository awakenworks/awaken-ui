import { describe, expect, it } from "vitest";
import { computeVirtualWindow, toggleAllSelectionKeys, toggleSelectionKey } from "./data-grid.js";

describe("pure data-grid helpers", () => {
  it("computes virtual window indices and spacer paddings", () => {
    const win = computeVirtualWindow({
      totalCount: 1000,
      rowHeight: 40,
      viewportHeight: 400,
      scrollTop: 800,
      overscan: 2,
    });
    expect(win.startIndex).toBe(18);
    expect(win.endIndex).toBe(32);
    expect(win.topPadding).toBe(720);
    expect(win.bottomPadding).toBe((1000 - 32) * 40);
  });

  it("toggles single and page-wide selection sets cleanly", () => {
    const s1 = toggleSelectionKey(new Set(["a"]), "b");
    expect([...s1]).toEqual(["a", "b"]);
    const s2 = toggleAllSelectionKeys(s1, ["a", "b"]);
    expect([...s2]).toEqual([]);
  });
});
