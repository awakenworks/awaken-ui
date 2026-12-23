import { useId, useState, type ReactNode, type Ref } from "react";
import { CalendarRange, X } from "../../icons/index.js";
import { cx } from "../../internal/cx.js";
import { HeadlessPopover } from "../../internal/headless/popover.js";
import {
  formatDisplayDate,
  formatIsoDate,
  parseIsoDate,
  type DateRangeValue,
} from "../../pure/calendar.js";
import { useUiLabels } from "../primitives/ui-labels.js";
import { CalendarGridPanel, type DatePickerLabels } from "./calendar-grid.js";
import { Field } from "./field.js";

export type { DateRangeValue } from "../../pure/calendar.js";
export type { DatePickerLabels } from "./calendar-grid.js";

export interface DatePickerProps {
  readonly value: string | null;
  readonly onValueChange: (isoDate: string | null) => void;
  readonly label?: ReactNode | undefined;
  readonly description?: ReactNode | undefined;
  readonly error?: ReactNode | undefined;
  readonly required?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  readonly clearable?: boolean | undefined;
  readonly min?: string | undefined;
  readonly max?: string | undefined;
  readonly locale?: string | undefined;
  readonly weekStartsOn?: 0 | 1 | undefined;
  readonly id?: string | undefined;
  readonly labels?: DatePickerLabels | undefined;
  readonly className?: string | undefined;
  readonly ref?: Ref<HTMLButtonElement> | undefined;
}

export interface DateRangePickerProps {
  readonly value: DateRangeValue;
  readonly onValueChange: (range: DateRangeValue) => void;
  readonly label?: ReactNode | undefined;
  readonly description?: ReactNode | undefined;
  readonly error?: ReactNode | undefined;
  readonly required?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  readonly clearable?: boolean | undefined;
  readonly min?: string | undefined;
  readonly max?: string | undefined;
  readonly locale?: string | undefined;
  readonly weekStartsOn?: 0 | 1 | undefined;
  readonly id?: string | undefined;
  readonly presets?: readonly { readonly label: string; readonly value: DateRangeValue }[] | undefined;
  readonly labels?: DatePickerLabels | undefined;
  readonly className?: string | undefined;
  readonly ref?: Ref<HTMLButtonElement> | undefined;
}

function resolveLocale(explicit: string | undefined): string {
  if (explicit) return explicit;
  if (typeof document !== "undefined" && document.documentElement.lang) {
    return document.documentElement.lang;
  }
  return "en";
}

function initialViewMonth(anchorIso: string | null): { readonly year: number; readonly month: number } {
  const parsed = parseIsoDate(anchorIso);
  if (parsed) return { year: parsed.year, month: parsed.month };
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

/**
 * Product-neutral ISO `YYYY-MM-DD` date picker backed by private Base UI Popover
 * and zero external date dependencies. Supports explicit BCP 47 locale formatting,
 * min/max bounds, RTL arrow navigation, and `Field` + `UiLabelsProvider` integration.
 */
export function DatePicker({
  value,
  onValueChange,
  label,
  description,
  error,
  required = false,
  disabled = false,
  clearable = false,
  min,
  max,
  locale,
  weekStartsOn = 1,
  id: suppliedId,
  labels,
  className,
  ref,
}: DatePickerProps) {
  const uiLabels = useUiLabels();
  const generatedId = useId();
  const resolvedLocale = resolveLocale(locale);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => initialViewMonth(value));
  const [focusedIso, setFocusedIso] = useState(() => value ?? formatIsoDate(view.year, view.month, 1));

  const displayText = value ? formatDisplayDate(value, resolvedLocale) : "";
  const placeholder = labels?.placeholder ?? uiLabels.selectPlaceholder ?? "Select date…";
  const clearLabel = labels?.clear ?? uiLabels.clear ?? "Clear";

  const renderControl = (fieldContext?: {
    readonly id: string;
    readonly describedBy: string | undefined;
    readonly invalid: boolean;
  }) => {
    const controlId = fieldContext?.id ?? suppliedId ?? generatedId;
    const invalid = fieldContext?.invalid ?? error !== undefined;
    return (
      <div className={cx("ui-date-picker", invalid && "ui-date-picker--invalid", className)}>
        <HeadlessPopover.Root
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (next) {
              const target = initialViewMonth(value);
              setView(target);
              setFocusedIso(value ?? formatIsoDate(target.year, target.month, 1));
            }
          }}
        >
          <HeadlessPopover.Trigger
            nativeButton
            render={
              <button
                ref={ref}
                id={controlId}
                type="button"
                className="ui-date-picker__trigger"
                disabled={disabled}
                aria-describedby={fieldContext?.describedBy}
                aria-invalid={invalid || undefined}
                aria-haspopup="dialog"
              >
                <CalendarRange size={15} aria-hidden="true" />
                <span className={cx(!displayText && "ui-date-picker__placeholder")}>
                  {displayText || placeholder}
                </span>
              </button>
            }
          />
          {clearable && value && !disabled ? (
            <button
              type="button"
              className="ui-date-picker__clear"
              aria-label={clearLabel}
              onClick={() => onValueChange(null)}
            >
              <X size={14} aria-hidden="true" />
            </button>
          ) : null}
          <HeadlessPopover.Portal>
            <HeadlessPopover.Positioner side="bottom" align="start" sideOffset={6} className="ui-popover__positioner">
              <HeadlessPopover.Popup className="ui-popover__content ui-date-picker__popup" role="dialog" aria-label={labels?.calendarLabel ?? placeholder}>
                <CalendarGridPanel
                  viewYear={view.year}
                  viewMonth={view.month}
                  onViewChange={setView}
                  locale={resolvedLocale}
                  weekStartsOn={weekStartsOn}
                  min={min}
                  max={max}
                  selectedIso={value}
                  focusedIso={focusedIso}
                  onFocusIso={setFocusedIso}
                  onSelectIso={(iso) => {
                    onValueChange(iso);
                    setOpen(false);
                  }}
                  labels={labels}
                />
              </HeadlessPopover.Popup>
            </HeadlessPopover.Positioner>
          </HeadlessPopover.Portal>
        </HeadlessPopover.Root>
      </div>
    );
  };

  if (label !== undefined || description !== undefined || error !== undefined) {
    return (
      <Field label={label} help={description} error={error} required={required} controlId={suppliedId}>
        {(ctx) => renderControl(ctx)}
      </Field>
    );
  }
  return renderControl();
}

/**
 * Product-neutral ISO `YYYY-MM-DD` date range picker with optional quick presets.
 */
export function DateRangePicker({
  value,
  onValueChange,
  label,
  description,
  error,
  required = false,
  disabled = false,
  clearable = false,
  min,
  max,
  locale,
  weekStartsOn = 1,
  id: suppliedId,
  presets,
  labels,
  className,
  ref,
}: DateRangePickerProps) {
  const uiLabels = useUiLabels();
  const generatedId = useId();
  const resolvedLocale = resolveLocale(locale);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => initialViewMonth(value.start));
  const [focusedIso, setFocusedIso] = useState(() => value.start ?? formatIsoDate(view.year, view.month, 1));

  const displayText =
    value.start && value.end
      ? `${formatDisplayDate(value.start, resolvedLocale)} – ${formatDisplayDate(value.end, resolvedLocale)}`
      : value.start
        ? `${formatDisplayDate(value.start, resolvedLocale)} – …`
        : "";
  const placeholder = labels?.placeholder ?? uiLabels.selectPlaceholder ?? "Select date range…";
  const clearLabel = labels?.clear ?? uiLabels.clear ?? "Clear";

  const handleSelectIso = (iso: string) => {
    if (!value.start || (value.start && value.end)) {
      onValueChange({ start: iso, end: null });
      return;
    }
    const [start, end] = iso >= value.start ? [value.start, iso] : [iso, value.start];
    onValueChange({ start, end });
    setOpen(false);
  };

  const renderControl = (fieldContext?: {
    readonly id: string;
    readonly describedBy: string | undefined;
    readonly invalid: boolean;
  }) => {
    const controlId = fieldContext?.id ?? suppliedId ?? generatedId;
    const invalid = fieldContext?.invalid ?? error !== undefined;
    return (
      <div className={cx("ui-date-picker", invalid && "ui-date-picker--invalid", className)}>
        <HeadlessPopover.Root
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (next) {
              const target = initialViewMonth(value.start);
              setView(target);
              setFocusedIso(value.start ?? formatIsoDate(target.year, target.month, 1));
            }
          }}
        >
          <HeadlessPopover.Trigger
            nativeButton
            render={
              <button
                ref={ref}
                id={controlId}
                type="button"
                className="ui-date-picker__trigger"
                disabled={disabled}
                aria-describedby={fieldContext?.describedBy}
                aria-invalid={invalid || undefined}
                aria-haspopup="dialog"
              >
                <CalendarRange size={15} aria-hidden="true" />
                <span className={cx(!displayText && "ui-date-picker__placeholder")}>
                  {displayText || placeholder}
                </span>
              </button>
            }
          />
          {clearable && (value.start || value.end) && !disabled ? (
            <button
              type="button"
              className="ui-date-picker__clear"
              aria-label={clearLabel}
              onClick={() => onValueChange({ start: null, end: null })}
            >
              <X size={14} aria-hidden="true" />
            </button>
          ) : null}
          <HeadlessPopover.Portal>
            <HeadlessPopover.Positioner side="bottom" align="start" sideOffset={6} className="ui-popover__positioner">
              <HeadlessPopover.Popup className="ui-popover__content ui-date-picker__popup" role="dialog" aria-label={labels?.calendarLabel ?? placeholder}>
                <CalendarGridPanel
                  viewYear={view.year}
                  viewMonth={view.month}
                  onViewChange={setView}
                  locale={resolvedLocale}
                  weekStartsOn={weekStartsOn}
                  min={min}
                  max={max}
                  range={value}
                  focusedIso={focusedIso}
                  onFocusIso={setFocusedIso}
                  onSelectIso={handleSelectIso}
                  labels={labels}
                  presets={presets}
                  onSelectPreset={(presetRange) => {
                    onValueChange(presetRange);
                    setOpen(false);
                  }}
                />
              </HeadlessPopover.Popup>
            </HeadlessPopover.Positioner>
          </HeadlessPopover.Portal>
        </HeadlessPopover.Root>
      </div>
    );
  };

  if (label !== undefined || description !== undefined || error !== undefined) {
    return (
      <Field label={label} help={description} error={error} required={required} controlId={suppliedId}>
        {(ctx) => renderControl(ctx)}
      </Field>
    );
  }
  return renderControl();
}
