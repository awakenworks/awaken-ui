export interface CalendarDayCell {
  /** Canonical ISO calendar date (`YYYY-MM-DD`). */
  readonly iso: string;
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly inCurrentMonth: boolean;
}

export interface DateRangeValue {
  readonly start: string | null;
  readonly end: string | null;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseIsoDate(iso: string | null | undefined): { readonly year: number; readonly month: number; readonly day: number } | null {
  if (!iso) return null;
  const match = ISO_DATE_RE.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year
    || check.getUTCMonth() !== month - 1
    || check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function formatIsoDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function addDaysIso(iso: string, deltaDays: number): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return iso;
  const d = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + deltaDays));
  return formatIsoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function addMonthsYearMonth(
  year: number,
  month: number,
  deltaMonths: number,
): { readonly year: number; readonly month: number } {
  const total = year * 12 + (month - 1) + deltaMonths;
  const nextYear = Math.floor(total / 12);
  const nextMonth = ((total % 12) + 12) % 12 + 1;
  return { year: nextYear, month: nextMonth };
}

export function isDateOutOfBounds(
  iso: string,
  min?: string | undefined,
  max?: string | undefined,
): boolean {
  if (min && iso < min) return true;
  if (max && iso > max) return true;
  return false;
}

export function isDateInRange(iso: string, range: DateRangeValue): boolean {
  if (!range.start || !range.end) return false;
  const [low, high] = range.start <= range.end ? [range.start, range.end] : [range.end, range.start];
  return iso >= low && iso <= high;
}

/**
 * Build a 42-cell (6-week) calendar grid for `(year, month)` (`month` is 1-12).
 * `weekStartsOn`: `0` = Sunday, `1` = Monday (default).
 */
export function buildMonthGrid(
  year: number,
  month: number,
  weekStartsOn: 0 | 1 = 1,
): readonly CalendarDayCell[] {
  const firstOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const firstDow = firstOfMonth.getUTCDay();
  const leading = (firstDow - weekStartsOn + 7) % 7;
  const startUtc = new Date(Date.UTC(year, month - 1, 1 - leading));
  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(
      Date.UTC(startUtc.getUTCFullYear(), startUtc.getUTCMonth(), startUtc.getUTCDate() + i),
    );
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const day = d.getUTCDate();
    cells.push({
      iso: formatIsoDate(y, m, day),
      year: y,
      month: m,
      day,
      inCurrentMonth: y === year && m === month,
    });
  }
  return cells;
}

/** Explicit BCP 47 weekday short labels aligned to `weekStartsOn`. */
export function getWeekdayLabels(locale: string, weekStartsOn: 0 | 1 = 1): readonly string[] {
  const formatter = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  // 2024-01-07 is a Sunday in UTC
  const startDay = weekStartsOn === 1 ? 8 : 7;
  return Array.from({ length: 7 }, (_, i) => formatter.format(new Date(Date.UTC(2024, 0, startDay + i))));
}

/** Explicit BCP 47 month + year header label (never relies on host default locale). */
export function formatMonthHeading(year: number, month: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

/** Explicit BCP 47 readable date display string for an ISO `YYYY-MM-DD` value. */
export function formatDisplayDate(iso: string | null | undefined, locale: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return "";
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)));
}
