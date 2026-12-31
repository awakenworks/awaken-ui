import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useHistoryStack } from "./use-history-stack.js";

function ShortcutHarness() {
  const history = useHistoryStack(0, { bindKeyboardShortcuts: true });
  return (
    <div>
      <output data-testid="val">{history.state}</output>
      <button type="button" onClick={() => history.push((n) => n + 1)}>
        Inc
      </button>
      <input aria-label="Editor input" />
    </div>
  );
}

describe("useHistoryStack", () => {
  it("supports push, replacePresent, undo, redo, and reset", () => {
    const { result } = renderHook(() => useHistoryStack("a", { maxDepth: 10 }));

    act(() => {
      result.current.push("b");
      result.current.push("c");
    });
    expect(result.current.state).toBe("c");
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(false);

    act(() => result.current.replacePresent("c-live"));
    expect(result.current.state).toBe("c-live");
    expect(result.current.stack.past).toEqual(["a", "b"]);

    act(() => result.current.undo());
    expect(result.current.state).toBe("b");
    expect(result.current.canRedo).toBe(true);

    act(() => result.current.redo());
    expect(result.current.state).toBe("c-live");

    act(() => result.current.reset("fresh"));
    expect(result.current.state).toBe("fresh");
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);
  });

  it("handles keyboard shortcuts outside text inputs and ignores them inside inputs", () => {
    render(<ShortcutHarness />);
    fireEvent.click(screen.getByRole("button", { name: "Inc" }));
    fireEvent.click(screen.getByRole("button", { name: "Inc" }));
    expect(screen.getByTestId("val")).toHaveTextContent("2");

    // Focused input should NOT trigger canvas/document undo
    const input = screen.getByLabelText("Editor input");
    fireEvent.keyDown(input, { key: "z", ctrlKey: true });
    expect(screen.getByTestId("val")).toHaveTextContent("2");

    // Window undo / redo
    fireEvent.keyDown(window, { key: "z", ctrlKey: true });
    expect(screen.getByTestId("val")).toHaveTextContent("1");

    fireEvent.keyDown(window, { key: "z", ctrlKey: true, shiftKey: true });
    expect(screen.getByTestId("val")).toHaveTextContent("2");

    fireEvent.keyDown(window, { key: "z", metaKey: true });
    expect(screen.getByTestId("val")).toHaveTextContent("1");

    fireEvent.keyDown(window, { key: "y", ctrlKey: true });
    expect(screen.getByTestId("val")).toHaveTextContent("2");
  });
});
