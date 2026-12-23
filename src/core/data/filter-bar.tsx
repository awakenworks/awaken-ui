import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx.js";
import { SearchField } from "../forms/search-field.js";
import { Button } from "../primitives/button.js";
import { useUiLabels } from "../primitives/ui-labels.js";

export interface FilterBarOption<Value extends string = string> {
  readonly value: Value;
  readonly label: ReactNode;
  readonly count?: number | undefined;
  readonly disabled?: boolean | undefined;
  readonly "data-testid"?: string | undefined;
}

export interface FilterBarLabels {
  readonly searchPlaceholder?: string | undefined;
  readonly searchAriaLabel?: string | undefined;
  readonly reset?: string | undefined;
  readonly formatMatchCount?: ((filtered: number, total: number) => ReactNode) | undefined;
}

export interface FilterBarProps<Value extends string = string>
  extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
  /** Selectable filter options (tabs/chips). */
  readonly options?: readonly FilterBarOption<Value>[] | undefined;
  /** Currently active option value when `options` are provided. */
  readonly value?: Value | undefined;
  readonly onValueChange?: ((value: Value) => void) | undefined;
  /** Optional search query & callback backed by IME-safe `SearchField`. */
  readonly query?: string | undefined;
  readonly onQueryChange?: ((query: string) => void) | undefined;
  readonly debounceMs?: number | undefined;
  /** Optional match counts for summary readout. */
  readonly filteredCount?: number | undefined;
  readonly totalCount?: number | undefined;
  /** Show a one-click reset button when filters or search are active. */
  readonly hasActiveFilters?: boolean | undefined;
  readonly onReset?: (() => void) | undefined;
  /** Optional trailing controls (e.g. secondary toggles or action buttons). */
  readonly actions?: ReactNode | undefined;
  readonly labels?: FilterBarLabels | undefined;
  readonly optionsAriaLabel?: string | undefined;
}

/**
 * Composable collection filter bar combining accessible filter chips/tabs,
 * IME-safe `SearchField`, live match count, and one-click reset.
 */
export function FilterBar<Value extends string = string>({
  options,
  value,
  onValueChange,
  query,
  onQueryChange,
  debounceMs = 0,
  filteredCount,
  totalCount,
  hasActiveFilters,
  onReset,
  actions,
  labels,
  optionsAriaLabel,
  className,
  ...props
}: FilterBarProps<Value>) {
  const uiLabels = useUiLabels();
  const searchPlaceholder = labels?.searchPlaceholder ?? uiLabels.search ?? "Search...";
  const resetLabel = labels?.reset ?? uiLabels.reset ?? "Reset";
  const formatMatchCount =
    labels?.formatMatchCount ?? ((filtered: number, total: number) => `${filtered} / ${total}`);
  const showReset = Boolean(onReset && (hasActiveFilters ?? Boolean(query?.trim())));

  return (
    <div {...props} className={cx("ui-filter-bar", className)}>
      {options && options.length > 0 ? (
        <div
          className="ui-filter-bar__options"
          role="tablist"
          aria-label={optionsAriaLabel ?? "Filters"}
        >
          {options.map((option) => {
            const active = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={option.disabled}
                className="ui-filter-bar__option"
                data-active={active ? "true" : undefined}
                data-testid={option["data-testid"]}
                onClick={() => onValueChange?.(option.value)}
              >
                <span>{option.label}</span>
                {option.count !== undefined ? (
                  <span className="ui-filter-bar__count">{option.count}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="ui-filter-bar__controls">
        {onQueryChange !== undefined ? (
          <SearchField
            className="ui-filter-bar__search"
            value={query ?? ""}
            onSearch={onQueryChange}
            debounceMs={debounceMs}
            placeholder={searchPlaceholder}
            ariaLabel={labels?.searchAriaLabel ?? searchPlaceholder}
          />
        ) : null}
        {filteredCount !== undefined && totalCount !== undefined ? (
          <span className="ui-filter-bar__summary" aria-live="polite">
            {formatMatchCount(filteredCount, totalCount)}
          </span>
        ) : null}
        {showReset ? (
          <Button type="button" size="sm" variant="ghost" onClick={onReset}>
            {resetLabel}
          </Button>
        ) : null}
        {actions}
      </div>
    </div>
  );
}
