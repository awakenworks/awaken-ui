import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useQueueKeys } from "./use-queue-keys.js";

function QueueHarness({
  selectedId,
  onSelect,
  onOpen,
  onClose,
  disabled = false,
  modalOpen = false,
}: {
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
  readonly onOpen?: (id: string) => void;
  readonly onClose?: () => void;
  readonly disabled?: boolean;
  readonly modalOpen?: boolean;
}) {
  useQueueKeys({
    ids: ["a", "b", "c"],
    selectedId,
    onSelect,
    onOpen,
    onClose,
    disabled,
  });
  return (
    <div>
      <input aria-label="Filter input" />
      <button type="button">Action</button>
      {modalOpen ? <div role="dialog" aria-modal="true">Modal</div> : null}
    </div>
  );
}

/**
 * Cause/Effect Decision Table for useQueueKeys:
 * - QK-1: J/ArrowDown steps forward and clamps at end; K/ArrowUp steps backward and clamps at start
 * - QK-2: Enter/O opens selected item; Escape closes selection
 * - QK-3: Typing inside inputs, pressing Enter on buttons, modifier keys, or open modal pauses stepping
 */
describe("useQueueKeys", () => {
  it("QK-1 & QK-2: navigates list boundaries and fires open/close callbacks", () => {
    const onSelect = vi.fn();
    const onOpen = vi.fn();
    const onClose = vi.fn();
    const { rerender } = render(
      <QueueHarness selectedId={null} onSelect={onSelect} onOpen={onOpen} onClose={onClose} />,
    );

    fireEvent.keyDown(window, { key: "j" });
    expect(onSelect).toHaveBeenLastCalledWith("a");

    rerender(<QueueHarness selectedId="b" onSelect={onSelect} onOpen={onOpen} onClose={onClose} />);
    fireEvent.keyDown(window, { key: "ArrowDown" });
    expect(onSelect).toHaveBeenLastCalledWith("c");
    fireEvent.keyDown(window, { key: "k" });
    expect(onSelect).toHaveBeenLastCalledWith("a");
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onOpen).toHaveBeenCalledWith("b");
    fireEvent.keyDown(window, { key: "o" });
    expect(onOpen).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("QK-3: pauses inside editable controls, on focused buttons for Enter, under modifiers, or with an open modal", () => {
    const onSelect = vi.fn();
    const onOpen = vi.fn();
    const { rerender } = render(
      <QueueHarness selectedId="a" onSelect={onSelect} onOpen={onOpen} />,
    );

    fireEvent.keyDown(screen.getByLabelText("Filter input"), { key: "j" });
    fireEvent.keyDown(screen.getByRole("button", { name: "Action" }), { key: "Enter" });
    fireEvent.keyDown(window, { key: "j", metaKey: true });
    expect(onSelect).not.toHaveBeenCalled();
    expect(onOpen).not.toHaveBeenCalled();

    rerender(<QueueHarness selectedId="a" onSelect={onSelect} onOpen={onOpen} modalOpen />);
    fireEvent.keyDown(window, { key: "j" });
    expect(onSelect).not.toHaveBeenCalled();
  });
});
