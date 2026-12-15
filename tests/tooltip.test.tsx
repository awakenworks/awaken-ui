import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { Tooltip, TooltipProvider } from "../src/index.js";

describe("Tooltip", () => {
  it("shows on focus and dismisses on Escape and blur", async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider delay={0}>
        <Tooltip content="Copy command" delay={0}>
          <button type="button">Copy</button>
        </Tooltip>
        <button type="button">Next control</button>
      </TooltipProvider>,
    );

    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    await user.tab();
    const trigger = screen.getByRole("button", { name: "Copy" });
    expect(trigger).toHaveFocus();

    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip).toHaveTextContent("Copy command");

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());

    // Re-focus via Tab cycle to verify blur dismissal
    await user.tab();
    expect(screen.getByRole("button", { name: "Next control" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Copy command");

    await user.tab();
    await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());
  });

  it("shows on pointer hover and dismisses on mouse leave", async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider delay={0} closeDelay={0}>
        <Tooltip content="Inspect details" delay={0} side="bottom">
          <button type="button">Inspect</button>
        </Tooltip>
      </TooltipProvider>,
    );

    const trigger = screen.getByRole("button", { name: "Inspect" });
    await user.hover(trigger);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Inspect details");

    await user.unhover(trigger);
    await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());
  });

  it("renders trigger directly with no popup when disabled or content is empty", async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider delay={0}>
        <Tooltip content="Hidden tip" delay={0} disabled>
          <button type="button">Disabled tip</button>
        </Tooltip>
        <Tooltip content="   " delay={0}>
          <button type="button">Blank tip</button>
        </Tooltip>
        <Tooltip content={null} delay={0}>
          <button type="button">Null tip</button>
        </Tooltip>
      </TooltipProvider>,
    );

    for (const name of ["Disabled tip", "Blank tip", "Null tip"]) {
      const btn = screen.getByRole("button", { name });
      await user.hover(btn);
      btn.focus();
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    }
  });

  it("links trigger aria-describedby to the open tooltip and clears it on dismissal without clobbering existing descriptions", async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider delay={0} closeDelay={0}>
        <p id="extra-hint">Static help</p>
        <Tooltip content="Keyboard shortcut hint" delay={0}>
          <button aria-describedby="extra-hint" type="button">
            Run
          </button>
        </Tooltip>
      </TooltipProvider>,
    );

    const trigger = screen.getByRole("button", { name: "Run" });
    expect(trigger).toHaveAttribute("aria-describedby", "extra-hint");

    await user.tab();
    expect(trigger).toHaveFocus();
    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip.id).toBeTruthy();
    expect(trigger.getAttribute("aria-describedby")).toBe(`extra-hint ${tooltip.id}`);
    expect(trigger).toHaveAccessibleDescription("Static help Keyboard shortcut hint");

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());
    expect(trigger).toHaveAttribute("aria-describedby", "extra-hint");
  });

  it("preserves wrapped child onClick, onFocus, className, and aria-label", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onFocus = vi.fn();

    render(
      <TooltipProvider delay={0}>
        <Tooltip content="Refresh list" delay={0}>
          <button
            aria-label="Refresh workspace"
            className="custom-trigger-class"
            onClick={onClick}
            onFocus={onFocus}
            type="button"
          >
            ↻
          </button>
        </Tooltip>
      </TooltipProvider>,
    );

    const trigger = screen.getByRole("button", { name: "Refresh workspace" });
    expect(trigger).toHaveClass("custom-trigger-class");

    await user.tab();
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Refresh list");

    await user.click(trigger);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("renders rich JSX ReactNode content cleanly", async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider delay={0}>
        <Tooltip
          content={
            <span>
              Save <kbd>⌘S</kbd>
            </span>
          }
          delay={0}
        >
          <button type="button">Save</button>
        </Tooltip>
      </TooltipProvider>,
    );

    await user.hover(screen.getByRole("button", { name: "Save" }));
    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip).toHaveTextContent("Save ⌘S");
    expect(tooltip.querySelector("kbd")).toHaveTextContent("⌘S");
  });
});
