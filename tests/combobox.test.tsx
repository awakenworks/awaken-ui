import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import {
  Combobox,
  UiLabelsProvider,
  defaultFilterComboboxOption,
  type ComboboxOption,
} from "../src/core/index.js";

const OPTIONS: readonly ComboboxOption[] = [
  {
    value: "claude-sonnet",
    label: "Claude Sonnet",
    description: "Balanced reasoning and speed",
    keywords: ["anthropic", "fast"],
    group: "Reasoning",
  },
  {
    value: "legacy-v1",
    label: "Legacy Engine",
    description: "Deprecated model unavailable for new runs",
    group: "Reasoning",
    disabled: true,
  },
  {
    value: "gemini-pro",
    label: "Gemini Pro",
    description: "Long-context multimodal engine",
    keywords: ["google", "multimodal"],
    group: "Reasoning",
  },
  {
    value: "gpt-mini",
    label: "GPT Mini",
    description: "Low-latency utility model",
    keywords: ["openai", "cheap"],
    group: "Utility",
  },
];

function StatefulCombobox({
  options = OPTIONS,
  initialValue = null,
  clearable = false,
  onSelectSpy,
}: {
  readonly options?: readonly ComboboxOption[];
  readonly initialValue?: string | null;
  readonly clearable?: boolean;
  readonly onSelectSpy?: (value: string | null, option: ComboboxOption | null) => void;
}) {
  const [value, setValue] = useState<string | null>(initialValue);
  return (
    <Combobox
      label="Model"
      options={options}
      value={value}
      clearable={clearable}
      onValueChange={(nextValue, nextOption) => {
        setValue(nextValue);
        onSelectSpy?.(nextValue, nextOption);
      }}
    />
  );
}

describe("Combobox", () => {
  it("opens popup, filters by label, description, keywords, and multi-term query, and hides empty groups", async () => {
    const user = userEvent.setup();
    render(<StatefulCombobox />);

    const input = screen.getByRole("combobox", { name: "Model" });
    await user.click(input);

    expect(await screen.findByRole("listbox", { name: "Model" })).toBeInTheDocument();
    expect(screen.getByText("Reasoning")).toBeInTheDocument();
    expect(screen.getByText("Utility")).toBeInTheDocument();

    // Filter by keyword + description multi-term query
    await user.type(input, "google multimodal");
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent("Gemini Pro");
    expect(screen.getByText("Reasoning")).toBeInTheDocument();
    expect(screen.queryByText("Utility")).not.toBeInTheDocument();

    // No match hides all groups and shows empty state
    await user.clear(input);
    await user.type(input, "nonexistent-engine");
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    expect(screen.queryByText("Reasoning")).not.toBeInTheDocument();
    expect(screen.getByText("No matching options")).toBeInTheDocument();
  });

  it("navigates with ArrowDown/ArrowUp skipping disabled options, selects on Enter, and closes on Escape", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<StatefulCombobox onSelectSpy={onSelect} />);

    const input = screen.getByRole("combobox", { name: "Model" });
    await user.click(input);
    await screen.findByRole("listbox", { name: "Model" });

    // ArrowDown -> first enabled (Claude Sonnet), ArrowDown again -> skips disabled Legacy Engine -> Gemini Pro
    await user.keyboard("{ArrowDown}{ArrowDown}");
    const geminiOption = screen.getByRole("option", { name: /Gemini Pro/ });
    expect(geminiOption).toHaveAttribute("data-highlighted");

    // ArrowUp goes back to Claude Sonnet (skipping disabled Legacy Engine)
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("option", { name: /Claude Sonnet/ })).toHaveAttribute("data-highlighted");

    // ArrowDown -> Gemini Pro -> Enter selects it
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onSelect).toHaveBeenCalledWith("gemini-pro", OPTIONS[2]);
    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    expect(input).toHaveValue("Gemini Pro");

    // Reopen and Escape closes popup cleanly without altering value
    await user.click(input);
    await screen.findByRole("listbox", { name: "Model" });
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    expect(input).toHaveValue("Gemini Pro");
  });

  it("ignores Enter during CJK IME composition (isComposing and keyCode 229)", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<StatefulCombobox onSelectSpy={onSelect} />);

    const input = screen.getByRole("combobox", { name: "Model" });
    await user.click(input);
    await screen.findByRole("listbox", { name: "Model" });
    await user.keyboard("{ArrowDown}");

    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole("listbox", { name: "Model" })).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole("listbox", { name: "Model" })).toBeInTheDocument();
  });

  it("resets value to null via clear button when clearable", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<StatefulCombobox initialValue="gpt-mini" clearable onSelectSpy={onSelect} />);

    const input = screen.getByRole("combobox", { name: "Model" });
    expect(input).toHaveValue("GPT Mini");

    const clearBtn = screen.getByRole("button", { name: "Clear" });
    await user.click(clearBtn);
    expect(onSelect).toHaveBeenCalledWith(null, null);
    expect(input).toHaveValue("");
  });

  it("supports controlled async search with loading status and empty state", async () => {
    const user = userEvent.setup();
    const onInputChange = vi.fn();
    const { rerender } = render(
      <Combobox
        label="Async catalog"
        options={[]}
        value={null}
        onValueChange={() => {}}
        inputValue=""
        onInputValueChange={onInputChange}
        loading
        labels={{ loading: "Searching catalog…", empty: "No remote hits" }}
      />,
    );

    const input = screen.getByRole("combobox", { name: "Async catalog" });
    await user.click(input);
    expect(await screen.findByText("Searching catalog…")).toBeInTheDocument();
    expect(screen.queryByText("No remote hits")).not.toBeInTheDocument();

    await user.type(input, "z");
    expect(onInputChange).toHaveBeenCalledWith("z");

    rerender(
      <Combobox
        label="Async catalog"
        options={[]}
        value={null}
        onValueChange={() => {}}
        inputValue="z"
        onInputValueChange={onInputChange}
        loading={false}
        labels={{ loading: "Searching catalog…", empty: "No remote hits" }}
      />,
    );

    expect(await screen.findByText("No remote hits")).toBeInTheDocument();
    expect(screen.queryByText("Searching catalog…")).not.toBeInTheDocument();
  });

  it("supports custom renderOption and Field wrapper with description, error, and aria-invalid", async () => {
    const user = userEvent.setup();
    render(
      <Combobox
        label="Deployment target"
        description="Choose the target cluster"
        error="Selection is required"
        required
        options={OPTIONS}
        value="claude-sonnet"
        onValueChange={() => {}}
        renderOption={(option, state) => (
          <span data-selected-flag={state.selected ? "yes" : "no"}>
            Custom: {option.label}
          </span>
        )}
      />,
    );

    const input = screen.getByRole("combobox", { name: "Deployment target" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Choose the target cluster Selection is required");

    await user.click(input);
    const customSelected = await screen.findByText("Custom: Claude Sonnet");
    expect(customSelected).toHaveAttribute("data-selected-flag", "yes");
  });

  it("inherits localized defaults from UiLabelsProvider when labels prop is omitted", async () => {
    const user = userEvent.setup();
    render(
      <UiLabelsProvider
        labels={{
          selectPlaceholder: "请选择模型…",
          noMatches: "没有匹配项",
          loading: "正在加载…",
          clear: "清除选择",
        }}
      >
        <StatefulCombobox initialValue="gpt-mini" clearable />
      </UiLabelsProvider>,
    );

    const input = screen.getByRole("combobox", { name: "Model" });
    expect(input).toHaveAttribute("placeholder", "请选择模型…");
    expect(screen.getByRole("button", { name: "清除选择" })).toBeInTheDocument();

    await user.click(input);
    await user.clear(input);
    await user.type(input, "不存在的选项");
    expect(await screen.findByText("没有匹配项")).toBeInTheDocument();
  });

  it("exports defaultFilterComboboxOption as a pure multi-term matcher", () => {
    expect(defaultFilterComboboxOption(OPTIONS[0]!, "anthropic balanced")).toBe(true);
    expect(defaultFilterComboboxOption(OPTIONS[0]!, "anthropic openai")).toBe(false);
  });
});
