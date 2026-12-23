import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UiLabelsProvider } from "../primitives/ui-labels.js";
import { DataGrid } from "./grid.js";

describe("DataGrid", () => {
  it("filters, sorts via accessible header button with aria-sort, and pages through consumer-owned state", () => {
    const setSort = vi.fn();
    const onRowClick = vi.fn();
    render(
      <DataGrid
        columns={[
          { key: "name", header: "Name", cell: (row) => row.name, sortValue: (row) => row.name },
          { key: "count", header: "Count", cell: (row) => row.count, align: "right" },
        ]}
        filter={(row, query) => row.name.toLowerCase().includes(query.toLowerCase())}
        labels={{
          searchPlaceholder: "Filter",
          previous: "Previous",
          next: "Next",
          formatRange: ({ total }) => `${total} rows`,
        }}
        locale="en"
        onRowClick={onRowClick}
        renderEmpty={() => "Empty"}
        renderLoading={() => <tbody />}
        rowKey={(row) => row.name}
        rows={[
          { name: "Beta", count: 2 },
          { name: "Alpha", count: 1 },
        ]}
        state={{
          q: "a",
          sort: "name",
          dir: "asc",
          page: 1,
          setPage: vi.fn(),
          setQ: vi.fn(),
          setSort,
        }}
      />,
    );
    const header = screen.getByRole("columnheader", { name: /Name/ });
    expect(header).toHaveAttribute("aria-sort", "ascending");
    expect(screen.getByRole("columnheader", { name: "Count" })).toHaveStyle({ textAlign: "end" });
    expect(screen.getAllByRole("row")[1]).toHaveTextContent("Alpha");

    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(setSort).toHaveBeenCalledWith("name");

    const dataRow = screen.getAllByRole("row")[1]!;
    fireEvent.keyDown(dataRow, { key: "Enter" });
    expect(onRowClick).toHaveBeenCalledWith({ name: "Alpha", count: 1 });
  });

  it("supports server mode, multi-row selection, column visibility toggle, and virtualization", () => {
    const onSelected = vi.fn();
    const onHidden = vi.fn();
    const rows = Array.from({ length: 200 }, (_, i) => ({
      id: `r-${i}`,
      name: `Row ${i}`,
      region: "us-east",
    }));

    render(
      <DataGrid
        mode="server"
        totalRows={200}
        rows={rows}
        columns={[
          { key: "name", header: "Name", cell: (r) => r.name, hideable: false },
          { key: "region", header: "Region", cell: (r) => r.region },
        ]}
        rowKey={(r) => r.id}
        selectedKeys={new Set(["r-0"])}
        onSelectedKeysChange={onSelected}
        hiddenColumns={new Set()}
        onHiddenColumnsChange={onHidden}
        virtualize={{ rowHeight: 36, maxHeight: 180, overscan: 2 }}
        labels={{
          searchPlaceholder: "Search",
          previous: "Prev",
          next: "Next",
          formatRange: ({ total }) => `${total} total`,
        }}
        renderEmpty={() => "Empty"}
        renderLoading={() => <tbody />}
        state={{
          q: "",
          sort: "",
          dir: "asc",
          page: 1,
          setPage: vi.fn(),
          setQ: vi.fn(),
          setSort: vi.fn(),
        }}
      />,
    );

    // Virtualization renders only a small slice of the 200 rows + bottom spacer
    expect(screen.getAllByRole("row").length).toBeLessThan(20);
    expect(screen.getByText("Row 0")).toBeVisible();
    expect(screen.queryByText("Row 150")).not.toBeInTheDocument();

    // Select row r-1
    fireEvent.click(screen.getByRole("checkbox", { name: "Select row r-1" }));
    expect(onSelected).toHaveBeenCalledWith(new Set(["r-0", "r-1"]));

    // Toggle column visibility
    fireEvent.click(screen.getByRole("button", { name: "Columns" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Region" }));
    expect(onHidden).toHaveBeenCalledWith(new Set(["region"]));
  });

  it("works in zero-boilerplate uncontrolled mode and inherits labels from UiLabelsProvider", () => {
    render(
      <UiLabelsProvider
        labels={{
          dataGrid: {
            searchPlaceholder: "Filter records",
            columnsButton: "Visible cols",
            formatRange: ({ from, to, total }) => `Showing ${from}-${to} / ${total}`,
          },
        }}
      >
        <DataGrid
          rows={[
            { id: "b", name: "Beta" },
            { id: "a", name: "Alpha" },
          ]}
          columns={[
            { key: "name", header: "Name", cell: (r) => r.name, sortValue: (r) => r.name },
          ]}
          rowKey={(r) => r.id}
          filter={(r, q) => r.name.toLowerCase().includes(q.toLowerCase())}
          columnVisibility
          defaultSort="name"
        />
      </UiLabelsProvider>,
    );

    expect(screen.getByText("Showing 1-2 / 2")).toBeVisible();
    expect(screen.getByRole("button", { name: "Visible cols" })).toBeVisible();
    expect(screen.getAllByRole("row")[1]).toHaveTextContent("Alpha");

    fireEvent.change(screen.getByPlaceholderText("Filter records"), { target: { value: "bet" } });
    expect(screen.getAllByRole("row")).toHaveLength(2);
    expect(screen.getAllByRole("row")[1]).toHaveTextContent("Beta");
  });

  it("supports getRowProps, root data-testid/className, SearchField clear, and resets page on sort", () => {
    const rows = [
      { id: "r1", name: "Gamma" },
      { id: "r2", name: "Beta" },
      { id: "r3", name: "Alpha" },
    ];
    render(
      <DataGrid
        data-testid="fleet-grid"
        className="custom-grid"
        rows={rows}
        pageSize={2}
        defaultSort="name"
        rowKey={(r) => r.id}
        filter={(r, q) => r.name.toLowerCase().includes(q.toLowerCase())}
        getRowProps={(r) => ({
          "data-testid": `row-${r.id}`,
          className: r.id === "r3" ? "is-highlighted" : undefined,
        })}
        columns={[
          { key: "name", header: "Name", cell: (r) => r.name, sortValue: (r) => r.name },
        ]}
      />,
    );

    expect(screen.getByTestId("fleet-grid")).toHaveClass("ui-data-grid", "custom-grid");
    expect(screen.getByTestId("row-r3")).toHaveClass("is-highlighted");

    // Advance to page 2, then toggle sort -> should reset to page 1
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("2 / 2")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(screen.getByText("1 / 2")).toBeVisible();
    expect(screen.getByTestId("row-r1")).toBeVisible();

    // SearchField clear button clears query
    const input = screen.getByPlaceholderText("Search...");
    fireEvent.change(input, { target: { value: "bet" } });
    expect(screen.getByTestId("row-r2")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(input).toHaveValue("");
  });

  it("supports explicit sortable columns in server mode without client sortValue", () => {
    const setSort = vi.fn();
    render(
      <DataGrid
        mode="server"
        totalRows={1}
        rows={[{ id: "1", name: "Alpha", note: "N/A" }]}
        rowKey={(r) => r.id}
        columns={[
          { key: "name", header: "Name", cell: (r) => r.name, sortable: true },
          { key: "note", header: "Note", cell: (r) => r.note },
        ]}
        state={{
          q: "",
          sort: "name",
          dir: "desc",
          page: 1,
          setPage: vi.fn(),
          setQ: vi.fn(),
          setSort,
        }}
      />,
    );

    const nameHeader = screen.getByRole("columnheader", { name: /Name/ });
    const noteHeader = screen.getByRole("columnheader", { name: "Note" });
    expect(nameHeader).toHaveAttribute("aria-sort", "descending");
    expect(noteHeader).not.toHaveAttribute("aria-sort");

    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(setSort).toHaveBeenCalledWith("name");
  });
});
