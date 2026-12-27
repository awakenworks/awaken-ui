import { isValidElement, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../internal/cx.js";
import { readStoredStringSet, writeStoredStringSet } from "../../internal/storage.js";
import {
  computeVirtualWindow,
  toggleAllSelectionKeys,
  toggleSelectionKey,
} from "../../pure/data-grid.js";
import { SearchField } from "../forms/search-field.js";
import { Button } from "../primitives/button.js";
import { useUiLabels } from "../primitives/ui-labels.js";
import { DataGridColumnMenu, DataGridMobileCards } from "./grid-mobile.js";
import type {
  DataGridClasses,
  DataGridColumn,
  DataGridColumnAlign,
  DataGridColumnSticky,
  DataGridLabels,
  DataGridProps,
  DataGridRowProps,
  DataGridState,
  DataGridVirtualizeOptions,
} from "./grid-types.js";

export type {
  DataGridClasses,
  DataGridColumn,
  DataGridColumnAlign,
  DataGridColumnSticky,
  DataGridLabels,
  DataGridProps,
  DataGridRowProps,
  DataGridState,
  DataGridVirtualizeOptions,
};

function logicalAlign(align: DataGridColumnAlign | undefined): "start" | "end" {
  return align === "right" || align === "end" ? "end" : "start";
}

function isNestedInteractiveTarget(target: EventTarget | null, row: HTMLElement): boolean {
  if (!(target instanceof Element)) return false;
  const interactive = target.closest(
    'a[href], button, input, select, textarea, summary, [role="button"], [role="link"]',
  );
  return interactive !== null && interactive !== row;
}

function wrapLoadingInTbody(node: ReactNode, colSpan: number): ReactNode {
  if (isValidElement(node) && node.type === "tbody") return node;
  return (
    <tbody>
      <tr>
        <td className="ui-data-grid__empty" colSpan={colSpan}>{node}</td>
      </tr>
    </tbody>
  );
}

/**
 * Full-featured interactive native `<table>` with search, accessible column sorting,
 * deterministic locale comparison, pagination, keyboard row activation, server mode,
 * multi-row selection, column visibility menu, fixed-height virtualization, sticky/nowrap columns,
 * and optional mobile cards.
 *
 * - **When to use**: collection pages and interactive tabular lists.
 * - **Instead use `DataTable`** for lightweight static or custom-grid ARIA tables without state controls.
 */
export function DataGrid<Row>({
  rows,
  columns,
  rowKey,
  state: controlledState,
  labels,
  defaultSort = "",
  defaultDir = "asc",
  columnVisibility = false,
  columnVisibilityStorageKey,
  getRowProps,
  className,
  "data-testid": testId,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  filter,
  onRowClick,
  pageSize = 20,
  loading = false,
  filterChips,
  toolbar,
  mode = "client",
  searchDebounceMs,
  totalRows,
  selectedKeys,
  onSelectedKeysChange,
  hiddenColumns: controlledHidden,
  onHiddenColumnsChange: controlledOnHiddenChange,
  virtualize,
  locale,
  mobileCards = false,
  mobileRowActionLabel,
  renderMobileLoading,
  renderLoading,
  renderEmpty,
  classes,
}: DataGridProps<Row>) {
  const uiLabels = useUiLabels();
  const [internalQ, setInternalQ] = useState("");
  const [internalSort, setInternalSort] = useState(defaultSort);
  const [internalDir, setInternalDir] = useState<"asc" | "desc">(defaultDir);
  const [internalPage, setInternalPage] = useState(1);
  const [internalHidden, setInternalHidden] = useState<ReadonlySet<string>>(
    () => readStoredStringSet(columnVisibilityStorageKey) ?? new Set(),
  );
  const handleInternalHiddenChange = (next: Set<string>) => {
    setInternalHidden(next);
    writeStoredStringSet(columnVisibilityStorageKey, next);
  };

  const state: DataGridState = controlledState ?? {
    q: internalQ,
    sort: internalSort,
    dir: internalDir,
    page: internalPage,
    setQ: (v) => { setInternalQ(v); setInternalPage(1); },
    setSort: (key) => {
      if (internalSort === key) setInternalDir((d) => (d === "asc" ? "desc" : "asc"));
      else { setInternalSort(key); setInternalDir("asc"); }
      setInternalPage(1);
    },
    setPage: setInternalPage,
  };

  const hiddenColumns = controlledHidden ?? (columnVisibility ? internalHidden : undefined);
  const onHiddenColumnsChange = controlledOnHiddenChange ?? (columnVisibility ? handleInternalHiddenChange : undefined);

  const dgLabels = uiLabels.dataGrid;
  const searchPlaceholder = labels?.searchPlaceholder ?? dgLabels?.searchPlaceholder ?? uiLabels.search ?? "Search...";
  const previousLabel = labels?.previous ?? dgLabels?.previous ?? uiLabels.previous ?? "Previous";
  const nextLabel = labels?.next ?? dgLabels?.next ?? uiLabels.next ?? "Next";
  const columnsButtonLabel = labels?.columnsButton ?? dgLabels?.columnsButton ?? "Columns";
  const selectAllLabel = labels?.selectAllRows ?? dgLabels?.selectAllRows ?? "Select all rows";
  const selectRowLabel = labels?.selectRow ?? dgLabels?.selectRow;
  const formatRange = labels?.formatRange ?? dgLabels?.formatRange ?? (({ from, to, total: t }) => `${from}-${to} of ${t}`);
  const effectiveRenderLoading = renderLoading ?? (() => uiLabels.loading ?? "Loading...");
  const effectiveRenderEmpty = renderEmpty ?? (() => uiLabels.empty ?? "No items");

  const [scrollTop, setScrollTop] = useState(0);
  const selectAllRef = useRef<HTMLInputElement | null>(null);
  const resolvedLocale =
    locale ?? (typeof document !== "undefined" && document.documentElement.lang ? document.documentElement.lang : "en");

  const visibleColumns = hiddenColumns
    ? columns.filter((col) => col.hideable === false || !hiddenColumns.has(col.key))
    : columns;
  const selectable = Boolean(selectedKeys && onSelectedKeysChange);
  const totalColSpan = visibleColumns.length + (selectable ? 1 : 0);

  let pageRows: readonly Row[];
  let total: number;
  if (mode === "server") {
    pageRows = rows;
    total = totalRows ?? rows.length;
  } else {
    const filtered = filter && state.q ? rows.filter((row) => filter(row, state.q)) : rows;
    const sortColumn = columns.find((column) => column.key === state.sort && column.sortValue);
    const sorted = sortColumn
      ? [...filtered].sort((a, b) => {
          const aValue = sortColumn.sortValue?.(a);
          const bValue = sortColumn.sortValue?.(b);
          const comparison =
            typeof aValue === "number" && typeof bValue === "number"
              ? aValue - bValue
              : String(aValue).localeCompare(String(bValue), resolvedLocale);
          return state.dir === "asc" ? comparison : -comparison;
        })
      : filtered;
    total = sorted.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const clampedPage = Math.min(state.page, pages);
    pageRows = virtualize ? sorted : sorted.slice((clampedPage - 1) * pageSize, clampedPage * pageSize);
  }

  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(state.page, pages);

  const visibleRowKeys = pageRows.map((row) => rowKey(row));
  const selectedOnPageCount = selectedKeys
    ? visibleRowKeys.filter((k) => selectedKeys.has(k)).length
    : 0;
  const allPageSelected = visibleRowKeys.length > 0 && selectedOnPageCount === visibleRowKeys.length;
  const somePageSelected = selectedOnPageCount > 0 && !allPageSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = somePageSelected;
    }
  }, [somePageSelected]);

  const virtualWindow = virtualize
    ? computeVirtualWindow({
        totalCount: pageRows.length,
        rowHeight: virtualize.rowHeight,
        viewportHeight: virtualize.maxHeight,
        scrollTop,
        overscan: virtualize.overscan,
      })
    : null;
  const renderedRows = virtualWindow
    ? pageRows.slice(virtualWindow.startIndex, virtualWindow.endIndex)
    : pageRows;

  const handleRowKeyDown = (row: Row) => (event: KeyboardEvent<HTMLTableRowElement>) => {
    if (!onRowClick || event.defaultPrevented) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    if (isNestedInteractiveTarget(event.target, event.currentTarget)) return;
    event.preventDefault();
    onRowClick(row);
  };

  const canConfigureColumns = Boolean(hiddenColumns && onHiddenColumnsChange);
  const resolvedSearchDebounceMs = searchDebounceMs ?? (mode === "server" ? 250 : 0);

  return (
    <div className={cx("ui-data-grid", className)} data-testid={testId}>
      <div className={cx("ui-data-grid__toolbar", classes?.toolbar)}>
        <div className={cx("ui-data-grid__toolbar-lead", classes?.toolbarLead)}>
          {filter || mode === "server" ? (
            <SearchField
              ariaLabel={searchPlaceholder}
              className={cx("ui-data-grid__search", classes?.search)}
              debounceMs={resolvedSearchDebounceMs}
              placeholder={searchPlaceholder}
              value={state.q}
              onSearch={state.setQ}
            />
          ) : null}
          {filterChips}
          {canConfigureColumns ? (
            <DataGridColumnMenu
              columns={columns}
              hiddenColumns={hiddenColumns!}
              onHiddenColumnsChange={onHiddenColumnsChange!}
              label={columnsButtonLabel}
            />
          ) : null}
          {toolbar}
        </div>
        <span className={cx("ui-data-grid__range", classes?.range)}>
          {total === 0 ? null : formatRange({
            from: virtualize ? 1 : (page - 1) * pageSize + 1,
            to: virtualize ? total : Math.min(page * pageSize, total),
            total,
          })}
        </span>
      </div>
      <div
        className={cx("ui-data-grid__scroll", classes?.scroll)}
        data-mobile-cards={mobileCards ? "true" : undefined}
        style={virtualize ? { maxBlockSize: virtualize.maxHeight, overflowY: "auto" } : undefined}
        onScroll={virtualize ? (event) => setScrollTop(event.currentTarget.scrollTop) : undefined}
      >
        <table
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          className={cx("ui-data-grid__table", classes?.table)}
        >
          <thead>
            <tr>
              {selectable ? (
                <th className="ui-data-grid__select-cell">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    aria-label={selectAllLabel}
                    checked={allPageSelected}
                    onChange={() =>
                      onSelectedKeysChange!(toggleAllSelectionKeys(selectedKeys!, visibleRowKeys))
                    }
                  />
                </th>
              ) : null}
              {visibleColumns.map((column) => {
                const align = logicalAlign(column.align);
                const isSortable = column.sortable ?? Boolean(column.sortValue);
                const isSorted = isSortable && state.sort === column.key;
                const ariaSort = isSortable
                  ? isSorted
                    ? state.dir === "asc"
                      ? "ascending"
                      : "descending"
                    : "none"
                  : undefined;
                return (
                  <th
                    key={column.key}
                    aria-sort={ariaSort}
                    data-nowrap={column.nowrap ? "true" : undefined}
                    data-sticky={column.sticky}
                    style={{ textAlign: align, width: column.width }}
                  >
                    {isSortable ? (
                      <button
                        type="button"
                        className="ui-data-grid__sort"
                        data-align={align}
                        onClick={() => state.setSort(column.key)}
                      >
                        <span>{column.header}</span>
                        <span aria-hidden="true" className={cx("ui-data-grid__sort-indicator", classes?.muted)} data-active={isSorted ? "true" : "false"}>
                          {isSorted ? (state.dir === "asc" ? "▲" : "▼") : "⇅"}
                        </span>
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          {loading ? wrapLoadingInTbody(effectiveRenderLoading(totalColSpan), totalColSpan) : (
            <tbody>
              {virtualWindow && virtualWindow.topPadding > 0 ? (
                <tr aria-hidden="true" className="ui-data-grid__spacer">
                  <td colSpan={totalColSpan} style={{ height: virtualWindow.topPadding, padding: 0, border: 0 }} />
                </tr>
              ) : null}
              {renderedRows.map((row, rowIndex) => {
                const key = rowKey(row);
                const isSelected = Boolean(selectedKeys?.has(key));
                const extraRowProps = getRowProps?.(row, rowIndex);
                const {
                  className: rowClassName,
                  style: rowStyle,
                  onClick: extraOnClick,
                  onKeyDown: extraOnKeyDown,
                  ...restRowProps
                } = extraRowProps ?? {};
                const clickable = Boolean(onRowClick || extraOnClick);
                return (
                  <tr
                    {...restRowProps}
                    className={rowClassName}
                    data-click={clickable ? "true" : undefined}
                    data-selected={isSelected ? "true" : undefined}
                    key={key}
                    tabIndex={restRowProps.tabIndex ?? (clickable ? 0 : undefined)}
                    style={virtualize ? { height: virtualize.rowHeight, ...rowStyle } : rowStyle}
                    onClick={clickable ? (event) => {
                      extraOnClick?.(event);
                      if (!event.defaultPrevented) onRowClick?.(row);
                    } : undefined}
                    onKeyDown={onRowClick || extraOnKeyDown ? (event) => {
                      extraOnKeyDown?.(event);
                      if (!event.defaultPrevented && onRowClick) handleRowKeyDown(row)(event);
                    } : undefined}
                  >
                    {selectable ? (
                      <td className="ui-data-grid__select-cell" onClick={(event) => event.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={selectRowLabel ? selectRowLabel(key) : `Select row ${key}`}
                          checked={isSelected}
                          onChange={() => onSelectedKeysChange!(toggleSelectionKey(selectedKeys!, key))}
                        />
                      </td>
                    ) : null}
                    {visibleColumns.map((column) => (
                      <td
                        key={column.key}
                        data-nowrap={column.nowrap ? "true" : undefined}
                        data-sticky={column.sticky}
                        style={{ textAlign: logicalAlign(column.align) }}
                      >
                        {column.cell(row)}
                      </td>
                    ))}
                  </tr>
                );
              })}
              {virtualWindow && virtualWindow.bottomPadding > 0 ? (
                <tr aria-hidden="true" className="ui-data-grid__spacer">
                  <td colSpan={totalColSpan} style={{ height: virtualWindow.bottomPadding, padding: 0, border: 0 }} />
                </tr>
              ) : null}
              {pageRows.length === 0 ? (
                <tr><td className="ui-data-grid__empty" colSpan={totalColSpan}>{effectiveRenderEmpty()}</td></tr>
              ) : null}
            </tbody>
          )}
        </table>
      </div>
      {mobileCards ? (
        <DataGridMobileCards
          rows={pageRows}
          columns={visibleColumns}
          rowKey={rowKey}
          loading={loading}
          onRowClick={onRowClick}
          mobileRowActionLabel={mobileRowActionLabel}
          renderMobileLoading={renderMobileLoading}
          renderEmpty={effectiveRenderEmpty}
          buttonClassName={classes?.button}
        />
      ) : null}
      {!virtualize && pages > 1 ? (
        <div className={cx("ui-data-grid__pager", classes?.pager)}>
          <Button className={classes?.button} disabled={page <= 1}
            onClick={() => state.setPage(page - 1)} type="button">
            {previousLabel}
          </Button>
          <span className={classes?.muted}>{page} / {pages}</span>
          <Button className={classes?.button} disabled={page >= pages}
            onClick={() => state.setPage(page + 1)} type="button">
            {nextLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
