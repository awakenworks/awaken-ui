import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx.js";
import { Button } from "../primitives/button.js";
import { useUiLabels } from "../primitives/ui-labels.js";

export interface BulkActionBarLabels {
  readonly regionLabel?: string | undefined;
  readonly clearSelection?: string | undefined;
  readonly formatSelected?: ((count: number) => ReactNode) | undefined;
}

export interface BulkActionBarProps extends HTMLAttributes<HTMLDivElement> {
  /** Number of currently selected rows/items. Returns `null` when `<= 0`. */
  readonly selectedCount: number;
  /** Consumer bulk action controls (buttons, menus, inline confirm triggers). */
  readonly actions: ReactNode;
  /** Clears the active multi-selection. */
  readonly onClear?: (() => void) | undefined;
  readonly labels?: BulkActionBarLabels | undefined;
}

/**
 * Contextual multi-selection action bar designed to pair with `DataGrid`'s
 * `selectedKeys` state. Hidden automatically when `selectedCount <= 0`.
 */
export function BulkActionBar({
  selectedCount,
  actions,
  onClear,
  labels,
  className,
  ...props
}: BulkActionBarProps) {
  const uiLabels = useUiLabels();
  if (selectedCount <= 0) return null;

  const regionLabel = labels?.regionLabel ?? "Bulk actions";
  const clearLabel = labels?.clearSelection ?? uiLabels.reset ?? "Clear";
  const formatSelected = labels?.formatSelected ?? ((count: number) => `${count} selected`);

  return (
    <div
      {...props}
      className={cx("ui-bulk-action-bar", className)}
      role="region"
      aria-label={regionLabel}
      aria-live="polite"
    >
      <div className="ui-bulk-action-bar__lead">
        <span className="ui-bulk-action-bar__count">{formatSelected(selectedCount)}</span>
        {onClear ? (
          <Button type="button" size="sm" variant="ghost" onClick={onClear}>
            {clearLabel}
          </Button>
        ) : null}
      </div>
      <div className="ui-bulk-action-bar__actions">{actions}</div>
    </div>
  );
}
