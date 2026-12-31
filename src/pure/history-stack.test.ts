import { describe, expect, it } from "vitest";
import {
  canRedoHistory,
  canUndoHistory,
  createHistoryStack,
  pushHistory,
  redoHistory,
  replacePresentHistory,
  resetHistory,
  undoHistory,
} from "./history-stack.js";

describe("pure history-stack", () => {
  it("pushes, undoes, redoes, and clears redo branch on new commit", () => {
    let stack = createHistoryStack({ x: 0 });
    expect(canUndoHistory(stack)).toBe(false);
    expect(canRedoHistory(stack)).toBe(false);

    stack = pushHistory(stack, { x: 10 });
    stack = pushHistory(stack, { x: 20 });
    expect(stack.present).toEqual({ x: 20 });
    expect(canUndoHistory(stack)).toBe(true);
    expect(canRedoHistory(stack)).toBe(false);

    stack = undoHistory(stack);
    expect(stack.present).toEqual({ x: 10 });
    expect(canRedoHistory(stack)).toBe(true);

    stack = redoHistory(stack);
    expect(stack.present).toEqual({ x: 20 });
    expect(canRedoHistory(stack)).toBe(false);

    stack = undoHistory(stack);
    stack = pushHistory(stack, { x: 15 });
    expect(stack.present).toEqual({ x: 15 });
    expect(stack.future).toEqual([]);
    expect(canRedoHistory(stack)).toBe(false);
  });

  it("caps history depth, skips equal pushes, supports live replacePresent, and resets cleanly", () => {
    let stack = createHistoryStack(1, { maxDepth: 2 });
    const same = pushHistory(stack, 1);
    expect(same).toBe(stack);

    stack = pushHistory(stack, 2);
    stack = pushHistory(stack, 3);
    stack = pushHistory(stack, 4);
    expect(stack.past).toEqual([2, 3]);
    expect(stack.present).toBe(4);

    const customSame = pushHistory(
      createHistoryStack({ v: 1 }),
      { v: 1 },
      { equals: (a, b) => a.v === b.v },
    );
    expect(customSame.past).toEqual([]);

    const preview = replacePresentHistory(stack, 40);
    expect(preview.present).toBe(40);
    expect(preview.past).toEqual([2, 3]);

    const cleared = resetHistory(preview, 99);
    expect(cleared).toEqual({ past: [], present: 99, future: [], maxDepth: 2 });
  });
});
