import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LoadingRow, LoadingState, SkeletonList } from "../feedback/state.js";
import { UiLabelsProvider, createUiLabels } from "../primitives/ui-labels.js";
import { BulkActionBar } from "./bulk-action-bar.js";
import { FilterBar } from "./filter-bar.js";

describe("FilterBar, BulkActionBar, and default loading labels", () => {
  it("renders FilterBar options, SearchField, match count, and one-click reset", () => {
    const onValueChange = vi.fn();
    const onQueryChange = vi.fn();
    const onReset = vi.fn();
    render(
      <FilterBar
        options={[
          { value: "all", label: "All", count: 12, "data-testid": "tab-all" },
          { value: "active", label: "Active", count: 4, "data-testid": "tab-active" },
        ]}
        value="active"
        onValueChange={onValueChange}
        query="north"
        onQueryChange={onQueryChange}
        filteredCount={4}
        totalCount={12}
        hasActiveFilters
        onReset={onReset}
      />,
    );

    expect(screen.getByTestId("tab-active")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("4 / 12")).toBeVisible();
    fireEvent.click(screen.getByTestId("tab-all"));
    expect(onValueChange).toHaveBeenCalledWith("all");

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("hides BulkActionBar when selectedCount <= 0 and renders actions + clear when selected", () => {
    const onClear = vi.fn();
    const { rerender } = render(
      <BulkActionBar selectedCount={0} actions={<button type="button">Archive</button>} onClear={onClear} />,
    );
    expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument();

    rerender(
      <BulkActionBar selectedCount={3} actions={<button type="button">Archive</button>} onClear={onClear} />,
    );
    expect(screen.getByText("3 selected")).toBeVisible();
    expect(screen.getByRole("button", { name: "Archive" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("inherits default loading labels for SkeletonList, LoadingState, and LoadingRow from UiLabelsProvider", () => {
    const labels = createUiLabels({ loading: "Syncing fleet..." });
    render(
      <UiLabelsProvider labels={labels}>
        <SkeletonList rows={2} />
        <LoadingState />
        <LoadingRow />
      </UiLabelsProvider>,
    );
    expect(screen.getByRole("status", { name: "Syncing fleet..." })).toBeVisible();
    expect(screen.getAllByText("Syncing fleet...")).toHaveLength(2);
  });
});
