import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { SlidersHorizontal } from "../../icons/index.js";
import { cx } from "../../internal/cx.js";
import {
  computeVirtualWindow,
  toggleAllSelectionKeys,
  toggleSelectionKey,
} from "../../pure/data-grid.js";
import { Popover } from "../overlays/popover.js";
import { Button } from "../primitives/button.js";

export type DataGridColumnAlign = "start" | "end" | "left" | "right";

export interface DataGridColumn<Row> {
  readonly key: string;
  readonly header: ReactNode;
  readonly cell: (row: Row) => ReactNode;
  readonly sortValue?: (row: Row) => string | number;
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
  readonly searchPlaceholder: string;
  readonly previous: ReactNode;
  readonly next: ReactNode;
  readonly formatRange: (range: {
    readonly from: number;
    readonly to: number;
    readonly total: number;
  }) => ReactNode;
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

export interface DataGridProps<Row> {
  readonly rows: readonly Row[];
  readonly columns: readonly DataGridColumn<Row>[];
  readonly rowKey: (row: Row) => string;
  readonly state: DataGridState;
  readonly labels: DataGridLabels;
  readonly filter?: (row: Row, query: string) => boolean;
  readonly onRowClick?: (row: Row) => void;
  readonly pageSize?: number;
  readonly loading?: boolean;
  readonly toolbar?: ReactNode;
  /** `"client"` (default) filters/sorts/slices locally; `"server"` renders `rows` as-is using `totalRows`. */
  readonly mode?: "client" | "server" | undefined;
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
  readonly renderLoading: (columns: number) => ReactNode;
  readonly renderEmpty: () => ReactNode;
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
  state,
  labels,
  filter,
  onRowClick,
  pageSize = 20,
  loading = false,
  toolbar,
  mode = "client",
  totalRows,
  selectedKeys,
  onSelectedKeysChange,
  hiddenColumns,
  onHiddenColumnsChange,
  virtualize,
  locale,
  mobileCards = false,
  mobileRowActionLabel,
  renderMobileLoading,
  renderLoading,
  renderEmpty,
  classes,
}: DataGridProps<Row>) {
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

  return (
    <>
      <div className={cx("ui-data-grid__toolbar", classes?.toolbar)}>
        <div className={cx("ui-data-grid__toolbar-lead", classes?.toolbarLead)}>
          {filter || mode === "server" ? (
            <input
              aria-label={labels.searchPlaceholder}
              className={cx("ui-input", "ui-data-grid__search", classes?.search)}
              placeholder={labels.searchPlaceholder}
              value={state.q}
              onChange={(event) => state.setQ(event.target.value)}
            />
          ) : null}
          {canConfigureColumns ? (
            <Popover
              aria-label={labels.columnsButton ?? "Columns"}
              placement="bottom-start"
              content={
                <div className="ui-data-grid__columns-menu">
                  {columns
                    .filter((col) => col.hideable !== false)
                    .map((col) => {
                      const visible = !hiddenColumns!.has(col.key);
                      return (
                        <label key={col.key} className="ui-data-grid__column-toggle">
                          <input
                            type="checkbox"
                            checked={visible}
                            onChange={() => {
                              const next = new Set(hiddenColumns);
                              if (visible) next.add(col.key);
                              else next.delete(col.key);
                              onHiddenColumnsChange!(next);
                            }}
                          />
                          <span>{col.header}</span>
                        </label>
                      );
                    })}
                </div>
              }
            >
              <Button type="button" size="sm" variant="secondary" icon={<SlidersHorizontal size={14} />}>
                {labels.columnsButton ?? "Columns"}
              </Button>
            </Popover>
          ) : null}
          {toolbar}
        </div>
        <span className={cx("ui-data-grid__range", classes?.range)}>
          {total === 0 ? null : labels.formatRange({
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
        <table className={cx("ui-data-grid__table", classes?.table)}>
          <thead>
            <tr>
              {selectable ? (
                <th className="ui-data-grid__select-cell">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    aria-label={labels.selectAllRows ?? "Select all rows"}
                    checked={allPageSelected}
                    onChange={() =>
                      onSelectedKeysChange!(toggleAllSelectionKeys(selectedKeys!, visibleRowKeys))
                    }
                  />
                </th>
              ) : null}
              {visibleColumns.map((column) => {
                const align = logicalAlign(column.align);
                const isSortable = Boolean(column.sortValue) || mode === "server";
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
                    {column.sortValue ? (
                      <button
                        type="button"
                        className="ui-data-grid__sort"
                        data-align={align}
                        onClick={() => state.setSort(column.key)}
                      >
                        <span>{column.header}</span>
                        {isSorted ? (
                          <span aria-hidden="true" className={classes?.muted}>
                            {state.dir === "asc" ? "▲" : "▼"}
                          </span>
                        ) : null}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          {loading ? renderLoading(totalColSpan) : (
            <tbody>
              {virtualWindow && virtualWindow.topPadding > 0 ? (
                <tr aria-hidden="true" className="ui-data-grid__spacer">
                  <td colSpan={totalColSpan} style={{ height: virtualWindow.topPadding, padding: 0, border: 0 }} />
                </tr>
              ) : null}
              {renderedRows.map((row) => {
                const key = rowKey(row);
                const isSelected = Boolean(selectedKeys?.has(key));
                return (
                  <tr
                    data-click={onRowClick ? "true" : undefined}
                    data-selected={isSelected ? "true" : undefined}
                    key={key}
                    tabIndex={onRowClick ? 0 : undefined}
                    style={virtualize ? { height: virtualize.rowHeight } : undefined}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    onKeyDown={onRowClick ? handleRowKeyDown(row) : undefined}
                  >
                    {selectable ? (
                      <td className="ui-data-grid__select-cell" onClick={(event) => event.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={labels.selectRow ? labels.selectRow(key) : `Select row ${key}`}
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
                <tr><td className="ui-data-grid__empty" colSpan={totalColSpan}>{renderEmpty()}</td></tr>
              ) : null}
            </tbody>
          )}
        </table>
      </div>
      {mobileCards ? (
        <div className="ui-data-grid__cards">
          {loading ? renderMobileLoading?.() : (
            <>
              {pageRows.map((row) => (
                <article className="ui-data-grid__card" key={rowKey(row)}>
                  <dl className="ui-data-grid__card-fields">
                    {visibleColumns.map((column) => (
                      <div className="ui-data-grid__card-field" key={column.key}>
                        <dt>{column.header}</dt>
                        <dd style={{ textAlign: logicalAlign(column.align) }}>{column.cell(row)}</dd>
                      </div>
                    ))}
                  </dl>
                  {onRowClick && mobileRowActionLabel ? (
                    <Button
                      className={classes?.button}
                      onClick={() => onRowClick(row)}
                      type="button"
                    >
                      {typeof mobileRowActionLabel === "function"
                        ? mobileRowActionLabel(row)
                        : mobileRowActionLabel}
                    </Button>
                  ) : null}
                </article>
              ))}
              {pageRows.length === 0 ? renderEmpty() : null}
            </>
          )}
        </div>
      ) : null}
      {!virtualize && pages > 1 ? (
        <div className={cx("ui-data-grid__pager", classes?.pager)}>
          <Button className={classes?.button} disabled={page <= 1}
            onClick={() => state.setPage(page - 1)} type="button">
            {labels.previous}
          </Button>
          <span className={classes?.muted}>{page} / {pages}</span>
          <Button className={classes?.button} disabled={page >= pages}
            onClick={() => state.setPage(page + 1)} type="button">
            {labels.next}
          </Button>
        </div>
      ) : null}
    </>
  );
}
