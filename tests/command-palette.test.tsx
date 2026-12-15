import { useRef, useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import {
  CommandPalette,
  type CommandPaletteItem,
  type CommandPaletteLabels,
} from "../src/index.js";

const LABELS: CommandPaletteLabels = {
  title: "Command palette",
  placeholder: "Search commands…",
  empty: "No matching commands",
  loading: "Searching…",
  close: "Close palette",
  resultsLabel: "Command results",
};

const SAMPLE_ITEMS: readonly CommandPaletteItem[] = [
  { id: "quick", label: "Quick action", shortcut: "Q" },
  {
    id: "open-settings",
    label: "Open Settings",
    description: "Manage workspace preferences",
    keywords: ["config", "prefs"],
    group: "Navigation",
    shortcut: ["⌘", ","],
  },
  {
    id: "disabled-item",
    label: "Locked Deploy",
    description: "Requires approval",
    group: "Actions",
    disabled: true,
  },
  {
    id: "create-agent",
    label: "Create Agent",
    description: "Launch a new autonomous worker",
    keywords: ["bot", "new"],
    group: "Actions",
    shortcut: "N",
  },
  {
    id: "open-billing",
    label: "Open Billing",
    group: "Navigation",
  },
];

describe("CommandPalette", () => {
  it("opens, focuses the combobox input, exposes ARIA semantics, and restores focus on Escape", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [open, setOpen] = useState(false);
      const opener = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button onClick={() => setOpen(true)} ref={opener} type="button">
            Launch palette
          </button>
          <CommandPalette
            items={SAMPLE_ITEMS}
            labels={LABELS}
            onOpenChange={setOpen}
            onSelect={() => undefined}
            open={open}
            restoreFocusTo={opener}
          />
        </>
      );
    }

    render(<Harness />);
    const opener = screen.getByRole("button", { name: "Launch palette" });
    await user.click(opener);

    const input = screen.getByRole("combobox", { name: LABELS.placeholder });
    const listbox = screen.getByRole("listbox", { name: "Command results" });
    await waitFor(() => expect(input).toHaveFocus());

    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(input).toHaveAttribute("aria-controls", listbox.id);
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(5);
    expect(input).toHaveAttribute("aria-activedescendant", options[0]!.id);
    expect(options[0]).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it("filters by label, description, and keywords, and orders ungrouped items before unique groups", async () => {
    const user = userEvent.setup();
    render(
      <CommandPalette
        items={SAMPLE_ITEMS}
        labels={LABELS}
        onOpenChange={() => undefined}
        onSelect={() => undefined}
        open
      />,
    );

    const groups = screen.getAllByRole("group");
    expect(groups.map((g) => g.textContent)).toEqual([
      expect.stringContaining("Navigation"),
      expect.stringContaining("Actions"),
    ]);

    // Ungrouped "Quick action" appears first, then both Navigation items grouped together, then Actions
    const optionLabels = screen
      .getAllByRole("option")
      .map((el) => el.querySelector(".ui-command-palette__item-label")?.textContent);
    expect(optionLabels).toEqual([
      "Quick action",
      "Open Settings",
      "Open Billing",
      "Locked Deploy",
      "Create Agent",
    ]);

    const input = screen.getByRole("combobox");
    await user.type(input, "prefs");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(screen.getByText("Open Settings")).toBeVisible();
    expect(screen.queryByText("Actions")).not.toBeInTheDocument();

    await user.clear(input);
    await user.type(input, "autonomous");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(screen.getByText("Create Agent")).toBeVisible();
    expect(screen.queryByText("Navigation")).not.toBeInTheDocument();
  });

  it("supports Arrow wrap-around skipping disabled items, Home/End, scrollIntoView, hover, and Enter selection", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onOpenChange = vi.fn();
    const scrollSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy;

    render(
      <CommandPalette
        items={SAMPLE_ITEMS}
        labels={LABELS}
        onOpenChange={onOpenChange}
        onSelect={onSelect}
        open
      />,
    );

    const input = screen.getByRole("combobox");
    const options = screen.getAllByRole("option");
    // Visual order: 0 Quick action, 1 Open Settings, 2 Open Billing, 3 Locked Deploy (disabled), 4 Create Agent
    expect(options[3]).toHaveAttribute("aria-disabled", "true");
    expect(input).toHaveAttribute("aria-activedescendant", options[0]!.id);

    // ArrowUp wraps around from 0 to last enabled (4: Create Agent)
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input).toHaveAttribute("aria-activedescendant", options[4]!.id);
    expect(scrollSpy).toHaveBeenCalled();

    // ArrowUp skips disabled index 3 -> lands on index 2 (Open Billing)
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input).toHaveAttribute("aria-activedescendant", options[2]!.id);

    // ArrowDown skips disabled index 3 -> lands on index 4 (Create Agent)
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input).toHaveAttribute("aria-activedescendant", options[4]!.id);

    // ArrowDown wraps around from 4 -> 0
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input).toHaveAttribute("aria-activedescendant", options[0]!.id);

    // End -> 4, Home -> 0
    fireEvent.keyDown(input, { key: "End" });
    expect(input).toHaveAttribute("aria-activedescendant", options[4]!.id);
    fireEvent.keyDown(input, { key: "Home" });
    expect(input).toHaveAttribute("aria-activedescendant", options[0]!.id);

    // Hovering disabled item does not activate it; hovering enabled item updates active
    fireEvent.mouseEnter(options[3]!);
    expect(input).toHaveAttribute("aria-activedescendant", options[0]!.id);
    fireEvent.mouseEnter(options[1]!);
    expect(input).toHaveAttribute("aria-activedescendant", options[1]!.id);

    // Clicking disabled item does nothing
    await user.click(options[3]!);
    expect(onSelect).not.toHaveBeenCalled();

    // Enter activates active enabled item (Open Settings) and closes
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "open-settings" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("does not activate or close on Enter during CJK IME composition (isComposing or keyCode 229)", () => {
    const onSelect = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <CommandPalette
        items={SAMPLE_ITEMS}
        labels={LABELS}
        onOpenChange={onOpenChange}
        onSelect={onSelect}
        open
      />,
    );

    const input = screen.getByRole("combobox");
    const composingEvent = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: "Enter",
      isComposing: true,
    });
    input.dispatchEvent(composingEvent);
    expect(onSelect).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
    expect(onSelect).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("supports controlled async search, loading status, empty action, shortcut badges, and custom renderItem", async () => {
    const user = userEvent.setup();
    const onQueryChange = vi.fn();
    const onEmptyAction = vi.fn();

    const { rerender } = render(
      <CommandPalette
        items={[]}
        labels={LABELS}
        loading
        onOpenChange={() => undefined}
        onQueryChange={onQueryChange}
        onSelect={() => undefined}
        open
        query="dep"
      />,
    );

    const input = screen.getByRole("combobox");
    expect(input).toHaveValue("dep");
    expect(screen.getByRole("listbox")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Searching…");

    await user.type(input, "l");
    expect(onQueryChange).toHaveBeenCalledWith("depl");

    // Empty state + emptyAction
    rerender(
      <CommandPalette
        emptyAction={
          <button onClick={onEmptyAction} type="button">
            Create command
          </button>
        }
        items={[]}
        labels={LABELS}
        loading={false}
        onOpenChange={() => undefined}
        onQueryChange={onQueryChange}
        onSelect={() => undefined}
        open
        query="zzz"
      />,
    );
    expect(screen.getByText(LABELS.empty)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Create command" }));
    expect(onEmptyAction).toHaveBeenCalledTimes(1);

    // Custom renderItem + shortcut kbd badges in footer
    rerender(
      <CommandPalette
        items={[SAMPLE_ITEMS[1]!]}
        labels={LABELS}
        onOpenChange={() => undefined}
        onSelect={() => undefined}
        open
        query=""
        renderItem={(item, state) => (
          <span data-testid="custom-item">
            {item.label}:{state.active ? "active" : "idle"}
          </span>
        )}
      />,
    );
    expect(screen.getByTestId("custom-item")).toHaveTextContent("Open Settings:active");
    expect(document.querySelectorAll(".ui-command-palette__hints .ui-kbd").length).toBeGreaterThan(0);
  });
});
