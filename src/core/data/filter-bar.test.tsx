import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LoadingRow, LoadingState, SkeletonList } from "../feedback/state.js";
import { ToastProvider, useToast } from "../feedback/toast.js";
import { UiLabelsProvider, createUiLabels } from "../primitives/ui-labels.js";
import { BulkActionBar } from "./bulk-action-bar.js";
import { FilterBar } from "./filter-bar.js";

function TriggerToast() {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.push({ message: "Saved" })}>
      Push toast
    </button>
  );
}

describe("FilterBar, BulkActionBar, ToastProvider, and default loading labels", () => {
  it("renders FilterBar toggle group (aria-pressed), inline filters, SearchField, match count, and one-click reset", () => {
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
        filters={<select aria-label="Status"><option value="">Any</option></select>}
        filteredCount={4}
        totalCount={12}
        hasActiveFilters
        onReset={onReset}
      />,
    );

    expect(screen.getByRole("group", { name: "Filters" })).toBeVisible();
    expect(screen.getByTestId("tab-active")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("tab-all")).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByLabelText("Status")).toBeVisible();
    expect(screen.getByText("4 / 12")).toBeVisible();
    fireEvent.click(screen.getByTestId("tab-all"));
    expect(onValueChange).toHaveBeenCalledWith("all");

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("supports BulkActionBar sticky mode, select-all, clear fallback via uiLabels.clear, and auto-hide", () => {
    const onClear = vi.fn();
    const onSelectAll = vi.fn();
    const labels = createUiLabels({ clear: "Clear selection", reset: "Reset filters" });
    const { rerender } = render(
      <UiLabelsProvider labels={labels}>
        <BulkActionBar
          selectedCount={0}
          totalCount={10}
          onSelectAll={onSelectAll}
          actions={<button type="button">Archive</button>}
          onClear={onClear}
        />
      </UiLabelsProvider>,
    );
    expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument();

    rerender(
      <UiLabelsProvider labels={labels}>
        <BulkActionBar
          sticky
          selectedCount={3}
          totalCount={10}
          onSelectAll={onSelectAll}
          actions={<button type="button">Archive</button>}
          onClear={onClear}
        />
      </UiLabelsProvider>,
    );
    const region = screen.getByRole("region", { name: "Bulk actions" });
    expect(region).toHaveAttribute("data-sticky", "true");
    expect(screen.getByText("3 selected")).toBeVisible();
    expect(screen.getByRole("button", { name: "Archive" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Select all (10)" }));
    expect(onSelectAll).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("inherits ToastProvider and loading labels from UiLabelsProvider", () => {
    const labels = createUiLabels({
      loading: "Syncing fleet...",
      toast: { regionLabel: "Alerts", dismiss: "Dismiss alert" },
    });
    render(
      <UiLabelsProvider labels={labels}>
        <ToastProvider>
          <TriggerToast />
          <SkeletonList rows={2} />
          <LoadingState />
          <LoadingRow />
        </ToastProvider>
      </UiLabelsProvider>,
    );
    expect(screen.getByRole("region", { name: "Alerts" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Push toast" }));
    expect(screen.getByRole("button", { name: "Dismiss alert" })).toBeVisible();
    expect(screen.getByRole("status", { name: "Syncing fleet..." })).toBeVisible();
    expect(screen.getAllByText("Syncing fleet...")).toHaveLength(2);
  });
});
