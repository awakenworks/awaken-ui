import type { HTMLAttributes } from "react";
import { cx } from "../../internal/cx.js";

/**
 * Composable ARIA table primitives (`<div role="table">`) for lightweight,
 * custom-laid-out tabular displays without built-in search/sort/pagination state.
 *
 * - **When to use**: compact inline summaries, diff tables, or custom CSS-grid rows.
 * - **Instead use `DataGrid`** for full interactive native `<table>` datasets with search, sorting, pagination, and mobile cards.
 */
export function DataTable({ className, layout = "grid", ...props }: HTMLAttributes<HTMLDivElement> & { readonly layout?: "grid" | "auto" }) {
  return <div {...props} className={cx("ui-table", className)} data-layout={layout} role="table" />;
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
