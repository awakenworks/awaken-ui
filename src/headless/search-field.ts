import { useCallback, useEffect, useRef, useState } from "react";

export interface UseSearchFieldOptions {
  readonly value: string;
  readonly onSearch: (value: string) => void;
  readonly debounceMs?: number | undefined;
}

export interface UseSearchFieldResult {
  readonly draft: string;
  readonly setDraft: (next: string) => void;
  readonly handleCompositionStart: () => void;
  readonly handleCompositionEnd: (next: string) => void;
  readonly clear: () => void;
}

/**
 * Pure headless debounced search state with IME composition protection and
 * immediate clear semantics. Syncs cleanly with URL-owned `value`.
 */
export function useSearchField({
  value,
  onSearch,
  debounceMs = 300,
}: UseSearchFieldOptions): UseSearchFieldResult {
  const [draft, setDraftState] = useState(value);
  const composing = useRef(false);
  const timerRef = useRef<number | null>(null);

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    setDraftState(value);
  }, [value]);

  useEffect(() => {
    clearPendingTimer();
    if (composing.current || debounceMs <= 0) return;
    const trimmed = draft.trim();
    if (trimmed === value) return;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (!composing.current) onSearch(trimmed);
    }, debounceMs);
    return clearPendingTimer;
  }, [clearPendingTimer, debounceMs, draft, onSearch, value]);

  const setDraft = useCallback(
    (next: string) => {
      clearPendingTimer();
      setDraftState(next);
      if (debounceMs <= 0 && !composing.current) {
        onSearch(next);
      }
    },
    [clearPendingTimer, debounceMs, onSearch],
  );

  const handleCompositionStart = useCallback(() => {
    composing.current = true;
    clearPendingTimer();
  }, [clearPendingTimer]);

  const handleCompositionEnd = useCallback(
    (next: string) => {
      composing.current = false;
      setDraft(next);
    },
    [setDraft],
  );

  const clear = useCallback(() => {
    clearPendingTimer();
    setDraftState("");
    if (value) onSearch("");
  }, [clearPendingTimer, onSearch, value]);

  return {
    draft,
    setDraft,
    handleCompositionStart,
    handleCompositionEnd,
    clear,
  };
}
