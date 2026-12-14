import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SearchField } from "./search-field.js";

/**
 * Cause/Effect Decision Table for SearchField:
 * - SF-1: Typing debounces onSearch; IME composition pauses debounce until compositionEnd
 * - SF-2: Clear button and Escape key clear immediately, invoke onSearch(""), and restore input focus
 * - SF-3: External value prop updates sync back into the input draft
 */
describe("SearchField", () => {
  it("SF-1 & SF-2: debounces input, respects IME composition, and clears via button or Escape with focus restore", () => {
    vi.useFakeTimers();
    const onSearch = vi.fn();
    render(<SearchField value="" onSearch={onSearch} placeholder="Filter records" debounceMs={200} />);

    const input = screen.getByPlaceholderText("Filter records");
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: "zhong" } });
    vi.advanceTimersByTime(300);
    expect(onSearch).not.toHaveBeenCalled();

    fireEvent.compositionEnd(input, { target: { value: "中文" } });
    vi.advanceTimersByTime(250);
    expect(onSearch).toHaveBeenCalledWith("中文");

    const clearBtn = screen.getByRole("button", { name: "Clear search" });
    fireEvent.click(clearBtn);
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();

    fireEvent.change(input, { target: { value: "abc" } });
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input).toHaveValue("");
    vi.useRealTimers();
  });

  it("SF-3: syncs external URL-driven value changes and supports custom localized labels", () => {
    const onSearch = vi.fn();
    const { rerender } = render(
      <SearchField
        value="initial"
        onSearch={onSearch}
        labels={{ search: "搜索", clear: "清空搜索" }}
      />,
    );
    const input = screen.getByRole("textbox", { name: "搜索" });
    expect(input).toHaveValue("initial");
    fireEvent.click(screen.getByRole("button", { name: "清空搜索" }));
    expect(onSearch).toHaveBeenCalledWith("");

    rerender(<SearchField value="synced" onSearch={onSearch} labels={{ search: "搜索" }} />);
    expect(input).toHaveValue("synced");
  });
});
