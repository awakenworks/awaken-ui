export const DEFAULT_SESSION_DRAFT_TTL_MS = 60 * 60 * 1_000;

interface StoredSessionDraft {
  readonly value: string;
  readonly savedAt: number;
}

export interface SessionDraftOptions {
  readonly storagePrefix?: string | undefined;
  readonly maxAgeMs?: number | undefined;
}

const DEFAULT_PREFIX = "awaken.session-draft:";

function resolveKey(scopeKey: string, options?: SessionDraftOptions): string {
  return `${options?.storagePrefix ?? DEFAULT_PREFIX}${scopeKey}`;
}

/**
 * Preserves unsent user text across session expiry or sign-in redirects using
 * TTL-bounded `sessionStorage`, failing safely when browser storage is blocked.
 */
export function saveSessionDraft(
  scopeKey: string,
  value: string,
  options?: SessionDraftOptions,
): void {
  const trimmed = value.trim();
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return;
    if (!trimmed) {
      window.sessionStorage.removeItem(resolveKey(scopeKey, options));
      return;
    }
    const payload: StoredSessionDraft = { value, savedAt: Date.now() };
    window.sessionStorage.setItem(resolveKey(scopeKey, options), JSON.stringify(payload));
  } catch {
    // Blocked browser storage must never disrupt editing.
  }
}

export function peekSessionDraft(
  scopeKey: string,
  options?: SessionDraftOptions,
): string | null {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return null;
    const key = resolveKey(scopeKey, options);
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSessionDraft>;
    if (typeof parsed.value !== "string" || typeof parsed.savedAt !== "number") return null;
    const maxAgeMs = options?.maxAgeMs ?? DEFAULT_SESSION_DRAFT_TTL_MS;
    if (Date.now() - parsed.savedAt > maxAgeMs) {
      window.sessionStorage.removeItem(key);
      return null;
    }
    return parsed.value;
  } catch {
    return null;
  }
}

export function takeSessionDraft(
  scopeKey: string,
  options?: SessionDraftOptions,
): string | null {
  const value = peekSessionDraft(scopeKey, options);
  clearSessionDraft(scopeKey, options);
  return value;
}

export function clearSessionDraft(
  scopeKey: string,
  options?: SessionDraftOptions,
): void {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return;
    window.sessionStorage.removeItem(resolveKey(scopeKey, options));
  } catch {
    // Ignore unavailable storage.
  }
}
