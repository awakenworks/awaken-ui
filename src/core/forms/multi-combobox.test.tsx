import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { MultiCombobox } from "./multi-combobox.js";

describe("MultiCombobox", () => {
  it("selects multiple options, renders removable chips, enforces maxSelected, and removes on Backspace", async () => {
    const user = userEvent.setup();
    const options = [
      { value: "prod", label: "Production", group: "Envs" },
      { value: "stage", label: "Staging", group: "Envs" },
      { value: "dev", label: "Development", group: "Envs" },
    ];

    function Demo() {
      const [value, setValue] = useState<string[]>(["prod"]);
      return (
        <MultiCombobox
          label="Environments"
          options={options}
          value={value}
          onValueChange={(next) => setValue(next)}
          maxSelected={2}
          clearable
        />
      );
    }

    render(<Demo />);
    expect(screen.getByText("Production")).toBeVisible();

    const input = screen.getByRole("combobox", { name: "Environments" });
    await user.click(input);
    const stageOption = await screen.findByRole("option", { name: "Staging" });
    await user.click(stageOption);
    expect(screen.getByRole("option", { name: "Development" })).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Escape}");
    expect(screen.getByText("Staging")).toBeVisible();

    // Remove via Backspace when input is empty
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(screen.queryByText("Staging")).not.toBeInTheDocument();

    // Remove remaining chip via button
    await user.click(screen.getByRole("button", { name: /Production/ }));
    expect(screen.queryByRole("button", { name: /Production/ })).not.toBeInTheDocument();
  });
});
