import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx.js";
import { Button } from "../primitives/button.js";
import { useUiLabels } from "../primitives/ui-labels.js";

export interface BulkActionBarLabels {
  readonly regionLabel?: string | undefined;
  readonly clearSelection?: string | undefined;
  readonly formatSelected?: ((count: number) => ReactNode) | undefined;
  readonly formatSelectAll?: ((total: number) => ReactNode) | undefined;
}

export interface BulkActionBarProps extends HTMLAttributes<HTMLDivElement> {
  /** Number of currently selected rows/items. Returns `null` when `<= 0`. */
  readonly selectedCount: number;
  /** Optional total selectable count; paired with `onSelectAll` to show a select-all action. */
  readonly totalCount?: number | undefined;
  /** Consumer bulk action controls (buttons, menus, inline confirm triggers). */
  readonly actions?: ReactNode | undefined;
  /** Selects all remaining items when `totalCount > selectedCount`. */
  readonly onSelectAll?: (() => void) | undefined;
  /** Clears the active multi-selection. */
  readonly onClear?: (() => void) | undefined;
  /** Pin the bar to the bottom of the scroll container using `--ui-z-sticky`. */
  readonly sticky?: boolean | undefined;
  readonly labels?: BulkActionBarLabels | undefined;
}

/**
 * Contextual multi-selection action bar designed to pair with `DataGrid`'s
 * `selectedKeys` state. Hidden automatically when `selectedCount <= 0`.
 */
export function BulkActionBar({
  selectedCount,
  totalCount,
  actions,
  onSelectAll,
  onClear,
  sticky = false,
  labels,
  className,
  ...props
}: BulkActionBarProps) {
  const uiLabels = useUiLabels();
  if (selectedCount <= 0) return null;

  const bbLabels = uiLabels.bulkActionBar;
  const regionLabel = labels?.regionLabel ?? bbLabels?.regionLabel ?? "Bulk actions";
  const clearLabel =
    labels?.clearSelection
    ?? bbLabels?.clearSelection
    ?? uiLabels.clear
    ?? uiLabels.reset
    ?? "Clear";
  const formatSelected =
    labels?.formatSelected
    ?? bbLabels?.formatSelected
    ?? ((count: number) => `${count} selected`);
  const formatSelectAll =
    labels?.formatSelectAll
    ?? bbLabels?.formatSelectAll
    ?? ((total: number) => `Select all (${total})`);
  const showSelectAll = Boolean(onSelectAll && totalCount !== undefined && selectedCount < totalCount);

  return (
    <div
      {...props}
      className={cx("ui-bulk-action-bar", className)}
      data-sticky={sticky ? "true" : undefined}
      role="region"
      aria-label={regionLabel}
      aria-live="polite"
    >
      <div className="ui-bulk-action-bar__lead">
        <span className="ui-bulk-action-bar__count">{formatSelected(selectedCount)}</span>
        {showSelectAll ? (
          <Button type="button" size="sm" variant="ghost" onClick={onSelectAll}>
            {formatSelectAll(totalCount!)}
          </Button>
        ) : null}
        {onClear ? (
          <Button type="button" size="sm" variant="ghost" onClick={onClear}>
            {clearLabel}
          </Button>
        ) : null}
      </div>
      {actions ? <div className="ui-bulk-action-bar__actions">{actions}</div> : null}
    </div>
  );
}
