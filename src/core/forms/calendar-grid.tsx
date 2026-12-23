import {
  useCallback,
  useMemo,
  useRef,
  type KeyboardEvent,
} from "react";
import { ArrowLeft, ArrowRight } from "../../icons/index.js";
import {
  addDaysIso,
  addMonthsYearMonth,
  buildMonthGrid,
  formatDisplayDate,
  formatIsoDate,
  formatMonthHeading,
  getWeekdayLabels,
  isDateInRange,
  isDateOutOfBounds,
  parseIsoDate,
  type DateRangeValue,
} from "../../pure/calendar.js";
import { Button } from "../primitives/button.js";
import { useUiLabels } from "../primitives/ui-labels.js";

export interface DatePickerLabels {
  readonly placeholder?: string | undefined;
  readonly clear?: string | undefined;
  readonly previousMonth?: string | undefined;
  readonly nextMonth?: string | undefined;
  readonly calendarLabel?: string | undefined;
}

export interface CalendarGridPanelProps {
  readonly viewYear: number;
  readonly viewMonth: number;
  readonly onViewChange: (next: { readonly year: number; readonly month: number }) => void;
  readonly locale: string;
  readonly weekStartsOn: 0 | 1;
  readonly min?: string | undefined;
  readonly max?: string | undefined;
  readonly selectedIso?: string | null | undefined;
  readonly range?: DateRangeValue | undefined;
  readonly focusedIso: string;
  readonly onFocusIso: (iso: string) => void;
  readonly onSelectIso: (iso: string) => void;
  readonly labels?: DatePickerLabels | undefined;
  readonly presets?: readonly { readonly label: string; readonly value: DateRangeValue }[] | undefined;
  readonly onSelectPreset?: ((range: DateRangeValue) => void) | undefined;
}

function isRtlElement(el: HTMLElement): boolean {
  const dir = el.closest<HTMLElement>("[dir]")?.getAttribute("dir")?.toLowerCase();
  if (dir === "rtl") return true;
  if (dir === "ltr") return false;
  return typeof getComputedStyle === "function" && getComputedStyle(el).direction === "rtl";
}

export function CalendarGridPanel({
  viewYear,
  viewMonth,
  onViewChange,
  locale,
  weekStartsOn,
  min,
  max,
  selectedIso,
  range,
  focusedIso,
  onFocusIso,
  onSelectIso,
  labels,
  presets,
  onSelectPreset,
}: CalendarGridPanelProps) {
  const uiLabels = useUiLabels();
  const cellRefs = useRef(new Map<string, HTMLButtonElement>());
  const weekdays = useMemo(() => getWeekdayLabels(locale, weekStartsOn), [locale, weekStartsOn]);
  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth, weekStartsOn), [viewYear, viewMonth, weekStartsOn]);
  const heading = useMemo(() => formatMonthHeading(viewYear, viewMonth, locale), [viewYear, viewMonth, locale]);

  const moveFocus = useCallback(
    (nextIso: string) => {
      const parsed = parseIsoDate(nextIso);
      if (parsed && (parsed.year !== viewYear || parsed.month !== viewMonth)) {
        onViewChange({ year: parsed.year, month: parsed.month });
      }
      onFocusIso(nextIso);
      requestAnimationFrame(() => {
        cellRefs.current.get(nextIso)?.focus();
      });
    },
    [onFocusIso, onViewChange, viewMonth, viewYear],
  );

  const handleCellKeyDown = (iso: string) => (event: KeyboardEvent<HTMLButtonElement>) => {
    const rtl = isRtlElement(event.currentTarget);
    if (event.key === "ArrowRight") {
      event.preventDefault();
      moveFocus(addDaysIso(iso, rtl ? -1 : 1));
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveFocus(addDaysIso(iso, rtl ? 1 : -1));
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      moveFocus(addDaysIso(iso, 7));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveFocus(addDaysIso(iso, -7));
    } else if (event.key === "PageDown") {
      event.preventDefault();
      const next = addMonthsYearMonth(viewYear, viewMonth, 1);
      onViewChange(next);
      onFocusIso(formatIsoDate(next.year, next.month, 1));
    } else if (event.key === "PageUp") {
      event.preventDefault();
      const prev = addMonthsYearMonth(viewYear, viewMonth, -1);
      onViewChange(prev);
      onFocusIso(formatIsoDate(prev.year, prev.month, 1));
    }
  };

  return (
    <div className="ui-calendar" role="application" aria-label={labels?.calendarLabel ?? heading}>
      {presets && presets.length > 0 && onSelectPreset ? (
        <div className="ui-calendar__presets">
          {presets.map((preset) => (
            <Button
              key={preset.label}
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onSelectPreset(preset.value)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      ) : null}
      <div className="ui-calendar__header">
        <Button
          type="button"
          size="sm"
          variant="icon"
          aria-label={labels?.previousMonth ?? uiLabels.previous ?? "Previous month"}
          icon={<ArrowLeft size={14} />}
          onClick={() => onViewChange(addMonthsYearMonth(viewYear, viewMonth, -1))}
        />
        <span className="ui-calendar__heading" aria-live="polite">{heading}</span>
        <Button
          type="button"
          size="sm"
          variant="icon"
          aria-label={labels?.nextMonth ?? uiLabels.next ?? "Next month"}
          icon={<ArrowRight size={14} />}
          onClick={() => onViewChange(addMonthsYearMonth(viewYear, viewMonth, 1))}
        />
      </div>
      <div className="ui-calendar__weekdays" aria-hidden="true">
        {weekdays.map((day) => (
          <span key={day} className="ui-calendar__weekday">{day}</span>
        ))}
      </div>
      <div className="ui-calendar__grid" role="grid" aria-label={heading}>
        {cells.map((cell) => {
          const disabled = isDateOutOfBounds(cell.iso, min, max);
          const isSelected =
            selectedIso === cell.iso
            || range?.start === cell.iso
            || range?.end === cell.iso;
          const inRange = range ? isDateInRange(cell.iso, range) : false;
          const isFocused = focusedIso === cell.iso;
          return (
            <button
              key={cell.iso}
              ref={(el) => {
                if (el) cellRefs.current.set(cell.iso, el);
                else cellRefs.current.delete(cell.iso);
              }}
              type="button"
              className="ui-calendar__day"
              disabled={disabled}
              tabIndex={isFocused ? 0 : -1}
              aria-label={formatDisplayDate(cell.iso, locale)}
              aria-pressed={isSelected}
              data-outside={!cell.inCurrentMonth ? "true" : undefined}
              data-selected={isSelected ? "true" : undefined}
              data-in-range={inRange ? "true" : undefined}
              onClick={() => {
                if (!disabled) onSelectIso(cell.iso);
              }}
              onKeyDown={handleCellKeyDown(cell.iso)}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
