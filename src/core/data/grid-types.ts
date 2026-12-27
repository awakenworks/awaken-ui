import type { HTMLAttributes, ReactNode } from "react";

export type DataGridColumnAlign = "start" | "end" | "left" | "right";
export type DataGridColumnSticky = "start" | "end";

export interface DataGridColumn<Row> {
  readonly key: string;
  readonly header: ReactNode;
  readonly cell: (row: Row) => ReactNode;
  readonly sortValue?: (row: Row) => string | number;
  /** Explicitly control column sorting (required for `mode="server"` columns without client `sortValue`). */
  readonly sortable?: boolean | undefined;
  readonly align?: DataGridColumnAlign;
  readonly width?: number | string;
  /** Prevent wrapping cell/header content (ideal for action columns and compact metrics). */
  readonly nowrap?: boolean | undefined;
  /** Pin this column to the inline-start or inline-end edge during horizontal scroll. */
  readonly sticky?: DataGridColumnSticky | undefined;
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
  /** Optional inline filter chips / segmented controls rendered directly inside the grid toolbar. */
  readonly filterChips?: ReactNode;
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
  /** Custom loading content; automatically wrapped in `<tbody><tr><td colSpan>` unless a `<tbody>` element is returned. */
  readonly renderLoading?: ((columns: number) => ReactNode) | undefined;
  readonly renderEmpty?: (() => ReactNode) | undefined;
  readonly classes?: DataGridClasses;
}
