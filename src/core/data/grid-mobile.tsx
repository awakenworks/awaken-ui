import type { ReactNode } from "react";
import { SlidersHorizontal } from "../../icons/index.js";
import { Popover } from "../overlays/popover.js";
import { Button } from "../primitives/button.js";
import type { DataGridColumn, DataGridColumnAlign } from "./grid.js";

export interface DataGridColumnMenuProps<Row> {
  readonly columns: readonly DataGridColumn<Row>[];
  readonly hiddenColumns: ReadonlySet<string>;
  readonly onHiddenColumnsChange: (next: Set<string>) => void;
  readonly label: string;
}

export function DataGridColumnMenu<Row>({
  columns,
  hiddenColumns,
  onHiddenColumnsChange,
  label,
}: DataGridColumnMenuProps<Row>) {
  return (
    <Popover
      aria-label={label}
      placement="bottom-start"
      content={
        <div className="ui-data-grid__columns-menu">
          {columns
            .filter((col) => col.hideable !== false)
            .map((col) => {
              const visible = !hiddenColumns.has(col.key);
              return (
                <label key={col.key} className="ui-data-grid__column-toggle">
                  <input
                    type="checkbox"
                    checked={visible}
                    onChange={() => {
                      const next = new Set(hiddenColumns);
                      if (visible) next.add(col.key);
                      else next.delete(col.key);
                      onHiddenColumnsChange(next);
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
        {label}
      </Button>
    </Popover>
  );
}

function logicalAlign(align: DataGridColumnAlign | undefined): "start" | "end" {
  return align === "end" || align === "right" ? "end" : "start";
}

export interface DataGridMobileCardsProps<Row> {
  readonly rows: readonly Row[];
  readonly columns: readonly DataGridColumn<Row>[];
  readonly rowKey: (row: Row) => string;
  readonly loading: boolean;
  readonly onRowClick?: ((row: Row) => void) | undefined;
  readonly mobileRowActionLabel?: ReactNode | ((row: Row) => ReactNode);
  readonly renderMobileLoading?: (() => ReactNode) | undefined;
  readonly renderEmpty: () => ReactNode;
  readonly buttonClassName?: string | undefined;
}

export function DataGridMobileCards<Row>({
  rows,
  columns,
  rowKey,
  loading,
  onRowClick,
  mobileRowActionLabel,
  renderMobileLoading,
  renderEmpty,
  buttonClassName,
}: DataGridMobileCardsProps<Row>) {
  return (
    <div className="ui-data-grid__cards">
      {loading ? renderMobileLoading?.() : (
        <>
          {rows.map((row) => (
            <article className="ui-data-grid__card" key={rowKey(row)}>
              <dl className="ui-data-grid__card-fields">
                {columns.map((column) => (
                  <div className="ui-data-grid__card-field" key={column.key}>
                    <dt>{column.header}</dt>
                    <dd style={{ textAlign: logicalAlign(column.align) }}>{column.cell(row)}</dd>
                  </div>
                ))}
              </dl>
              {onRowClick && mobileRowActionLabel ? (
                <Button
                  className={buttonClassName}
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
          {rows.length === 0 ? renderEmpty() : null}
        </>
      )}
    </div>
  );
}
