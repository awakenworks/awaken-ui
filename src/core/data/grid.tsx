import { useEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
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

export type DataGridColumnAlign = "start" | "end" | "left" | "right";

export interface DataGridColumn<Row> {
  readonly key: string;
  readonly header: ReactNode;
  readonly cell: (row: Row) => ReactNode;
  readonly sortValue?: (row: Row) => string | number;
  /** Explicitly control column sorting (required for `mode="server"` columns without client `sortValue`). */
  readonly sortable?: boolean | undefined;
  readonly align?: DataGridColumnAlign;
  readonly width?: number | string;
  /** Prevent hiding this column in the column visibility menu. */
  readonly hideable?: boolean | undefined;
}

export interface DataGridState {
  readonly q: string;
  readonly sort: string;
  readonly dir: "asc" | "desc";
  readonly page: number;
  readonly setQ: (value: string) => void;
  readonly setSort: (key: string) => void;
  readonly setPage: (page: number) => void;
}

export interface DataGridLabels {
  readonly searchPlaceholder?: string | undefined;
  readonly previous?: ReactNode | undefined;
  readonly next?: ReactNode | undefined;
  readonly formatRange?: ((range: {
    readonly from: number;
    readonly to: number;
    readonly total: number;
  }) => ReactNode) | undefined;
  readonly columnsButton?: string | undefined;
  readonly selectAllRows?: string | undefined;
  readonly selectRow?: ((rowKey: string) => string) | undefined;
}

export interface DataGridClasses {
  readonly toolbar?: string;
  readonly toolbarLead?: string;
  readonly search?: string;
  readonly range?: string;
  readonly scroll?: string;
  readonly table?: string;
  readonly muted?: string;
  readonly pager?: string;
  readonly button?: string;
}

export interface DataGridVirtualizeOptions {
  readonly rowHeight: number;
  readonly maxHeight: number;
  readonly overscan?: number | undefined;
}

export type DataGridRowProps = HTMLAttributes<HTMLTableRowElement> & {
  readonly "data-testid"?: string | undefined;
};

export interface DataGridProps<Row> {
  readonly rows: readonly Row[];
  readonly columns: readonly DataGridColumn<Row>[];
  readonly rowKey: (row: Row) => string;
  /** Optional controlled state; when omitted, `DataGrid` manages search, sort, and page internally. */
  readonly state?: DataGridState | undefined;
  /** Optional label overrides; defaults inherit from `UiLabelsProvider.dataGrid` and neutral English fallbacks. */
  readonly labels?: DataGridLabels | undefined;
  /** Initial sort column key for uncontrolled mode. */
  readonly defaultSort?: string | undefined;
  /** Initial sort direction for uncontrolled mode. */
  readonly defaultDir?: "asc" | "desc" | undefined;
  /** Enable uncontrolled column-visibility toggle menu when `hiddenColumns` is not controlled. */
  readonly columnVisibility?: boolean | undefined;
  /** Optional `localStorage` key for persisting uncontrolled hidden columns. */
  readonly columnVisibilityStorageKey?: string | undefined;
  /** Optional per-row HTML attributes (`data-testid`, `className`, `aria-selected`, etc.) merged onto `<tr>`. */
  readonly getRowProps?: ((row: Row, index: number) => DataGridRowProps | undefined) | undefined;
  /** Optional className applied to the root `.ui-data-grid` container. */
  readonly className?: string | undefined;
  /** Optional `data-testid` applied to the root `.ui-data-grid` container. */
  readonly "data-testid"?: string | undefined;
  /** Accessible name forwarded to the native `<table>` element (`aria-label`). */
  readonly "aria-label"?: string | undefined;
  /** Accessible name reference forwarded to the native `<table>` element (`aria-labelledby`). */
  readonly "aria-labelledby"?: string | undefined;
  readonly filter?: (row: Row, query: string) => boolean;
  readonly onRowClick?: (row: Row) => void;
  readonly pageSize?: number;
  readonly loading?: boolean;
  readonly toolbar?: ReactNode;
  /** `"client"` (default) filters/sorts/slices locally; `"server"` renders `rows` as-is using `totalRows`. */
  readonly mode?: "client" | "server" | undefined;
  /** Debounce delay (ms) for the built-in toolbar `SearchField`. Defaults to `250` in `"server"` mode and `0` in `"client"` mode. */
  readonly searchDebounceMs?: number | undefined;
  /** Required in `"server"` mode for accurate pagination & range display. */
  readonly totalRows?: number | undefined;
  /** Optional controlled multi-row selection state. */
  readonly selectedKeys?: ReadonlySet<string> | undefined;
  readonly onSelectedKeysChange?: ((next: Set<string>) => void) | undefined;
  /** Optional controlled hidden column keys (enables Columns toggle menu). */
  readonly hiddenColumns?: ReadonlySet<string> | undefined;
  readonly onHiddenColumnsChange?: ((next: Set<string>) => void) | undefined;
  /** Optional fixed-row-height windowed virtualization for large datasets. */
  readonly virtualize?: DataGridVirtualizeOptions | undefined;
  /** Explicit BCP 47 locale for deterministic string sorting; defaults to document lang or "en". */
  readonly locale?: string | undefined;
  /** Render a label-value card view below 760px while retaining the native table
   * for wider viewports. Products opt in after checking their cell content. */
  readonly mobileCards?: boolean;
  /** Accessible label for the per-card action when `onRowClick` is present. */
  readonly mobileRowActionLabel?: ReactNode | ((row: Row) => ReactNode);
  readonly renderMobileLoading?: () => ReactNode;
  readonly renderLoading?: ((columns: number) => ReactNode) | undefined;
  readonly renderEmpty?: (() => ReactNode) | undefined;
  readonly classes?: DataGridClasses;
}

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

/**
 * Full-featured interactive native `<table>` with search, accessible column sorting,
 * deterministic locale comparison, pagination, keyboard row activation, server mode,
 * multi-row selection, column visibility menu, fixed-height virtualization, and optional mobile cards.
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
  const handleInternalHiddenChange = (next: Set<string>) => { setInternalHidden(next); writeStoredStringSet(columnVisibilityStorageKey, next); };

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
  const effectiveRenderLoading = renderLoading ?? ((cols: number) => (
    <tbody><tr><td className="ui-data-grid__empty" colSpan={cols}>{uiLabels.loading ?? "Loading..."}</td></tr></tbody>
  ));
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
                    style={{
                      textAlign: align,
                      width: column.width,
                    }}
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
          {loading ? effectiveRenderLoading(totalColSpan) : (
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
                      <td key={column.key} style={{ textAlign: logicalAlign(column.align) }}>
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
