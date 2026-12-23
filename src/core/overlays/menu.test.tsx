import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../primitives/button.js";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./menu.js";

describe("DropdownMenu & ContextMenu", () => {
  it("opens, executes items, toggles checkbox/radio state, and skips disabled items", async () => {
    const onRename = vi.fn();
    const onDelete = vi.fn();

    function Demo() {
      const [pinned, setPinned] = useState(false);
      const [density, setDensity] = useState("comfortable");
      return (
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button>Actions</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuGroup>
              <DropdownMenuLabel>Manage</DropdownMenuLabel>
              <DropdownMenuItem onSelect={onRename} shortcut="R">
                Rename
              </DropdownMenuItem>
              <DropdownMenuItem disabled onSelect={onDelete}>
                Disabled action
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked={pinned} onCheckedChange={setPinned}>
              Pin item
            </DropdownMenuCheckboxItem>
            <DropdownMenuRadioGroup value={density} onValueChange={setDensity}>
              <DropdownMenuRadioItem value="comfortable">Comfortable</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="compact">Compact</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem tone="danger" onSelect={onDelete}>
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    }

    render(<Demo />);
    fireEvent.click(screen.getByRole("button", { name: "Actions" }));

    expect(await screen.findByRole("menu")).toBeVisible();
    expect(screen.getByText("Manage")).toBeVisible();

    const pinItem = screen.getByRole("menuitemcheckbox", { name: "Pin item" });
    expect(pinItem).toHaveAttribute("aria-checked", "false");
    fireEvent.click(pinItem);
    expect(pinItem).toHaveAttribute("aria-checked", "true");

    const compactItem = screen.getByRole("menuitemradio", { name: "Compact" });
    fireEvent.click(compactItem);
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(await screen.findByRole("menuitemradio", { name: "Compact" })).toHaveAttribute("aria-checked", "true");

    fireEvent.click(screen.getByRole("menuitem", { name: /Rename/ }));
    expect(onRename).toHaveBeenCalledOnce();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it("opens ContextMenu on right-click and triggers item selection", async () => {
    const user = userEvent.setup();
    const onInspect = vi.fn();

    render(
      <ContextMenu>
        <ContextMenuTrigger>
          <div>Canvas node</div>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <DropdownMenuItem onSelect={onInspect}>Inspect node</DropdownMenuItem>
        </ContextMenuContent>
      </ContextMenu>,
    );

    fireEvent.contextMenu(screen.getByText("Canvas node"));
    const inspectItem = await screen.findByRole("menuitem", { name: "Inspect node" });
    await user.click(inspectItem);
    expect(onInspect).toHaveBeenCalledOnce();
  });
});
