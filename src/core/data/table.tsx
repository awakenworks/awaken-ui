import type { HTMLAttributes } from "react";
import { cx } from "../../internal/cx.js";

export interface DataTableProps extends HTMLAttributes<HTMLDivElement> {
  readonly layout?: "grid" | "auto" | undefined;
  /** Wrap the table in an accessible keyboard-scrollable horizontal region (`role="region"`, `tabIndex={0}`). */
  readonly scrollLabel?: string | undefined;
  /** Optional className applied to the `.ui-table-scroll` container when `scrollLabel` is set. */
  readonly scrollClassName?: string | undefined;
  /** Apply `data-density="compact"` to the table (or scroll container) for dense console tables. */
  readonly compact?: boolean | undefined;
}

/**
 * Composable ARIA table primitives (`<div role="table">`) for lightweight,
 * custom-laid-out tabular displays without built-in search/sort/pagination state.
 *
 * - **When to use**: compact inline summaries, diff tables, or custom CSS-grid rows.
 * - **Instead use `DataGrid`** for full interactive native `<table>` datasets with search, sorting, pagination, and mobile cards.
 */
export function DataTable({
  className,
  layout = "grid",
  scrollLabel,
  scrollClassName,
  compact = false,
  ...props
}: DataTableProps) {
  const table = (
    <div
      {...props}
      className={cx("ui-table", className)}
      data-density={!scrollLabel && compact ? "compact" : undefined}
      data-layout={layout}
      role="table"
    />
  );
  if (!scrollLabel) return table;
  return (
    <div
      className={cx("ui-table-scroll", scrollClassName)}
      data-density={compact ? "compact" : undefined}
      role="region"
      aria-label={scrollLabel}
      tabIndex={0}
    >
      {table}
    </div>
  );
}

export function TableHead({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cx("ui-table__head", className)} role="rowgroup" />;
}

export function TableBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cx("ui-table__body", className)} role="rowgroup" />;
}

export function TableRow({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cx("ui-table__row", className)} role="row" />;
}

export function TableHeaderCell({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span {...props} className={cx("ui-table__th", className)} role="columnheader" />;
}

export function TableCell({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span {...props} className={cx("ui-table__td", className)} role="cell" />;
}
