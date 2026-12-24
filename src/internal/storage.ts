/**
 * Safe browser `localStorage` persistence helpers for opt-in UI preferences
 * (split ratios, hidden columns, theme/density). Always fail-safe in SSR,
 * private browsing, and quota-exceeded environments.
 */
function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readStoredString(key: string | undefined): string | null {
  if (!key) return null;
  try {
    return getSafeLocalStorage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function writeStoredString(key: string | undefined, value: string): void {
  if (!key) return;
  try {
    getSafeLocalStorage()?.setItem(key, value);
  } catch {
    // ignore storage failures
  }
}

export function readStoredNumber(key: string | undefined): number | null {
  const raw = readStoredString(key);
  if (raw === null || raw.trim() === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

export function writeStoredNumber(key: string | undefined, value: number): void {
  if (!Number.isFinite(value)) return;
  writeStoredString(key, String(value));
}

export function readStoredStringSet(key: string | undefined): Set<string> | null {
  const raw = readStoredString(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    return new Set(parsed.filter((item): item is string => typeof item === "string"));
  } catch {
    return null;
  }
}

export function writeStoredStringSet(
  key: string | undefined,
  values: ReadonlySet<string>,
): void {
  writeStoredString(key, JSON.stringify([...values].sort()));
}
