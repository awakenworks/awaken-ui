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
  const [draft, setDraft] = useState(value);
  const composing = useRef(false);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (composing.current) return;
    const trimmed = draft.trim();
    if (trimmed === value) return;
    const timer = window.setTimeout(() => {
      if (!composing.current) onSearch(trimmed);
    }, debounceMs);
    return () => window.clearTimeout(timer);
  }, [debounceMs, draft, onSearch, value]);

  const handleCompositionStart = useCallback(() => {
    composing.current = true;
  }, []);

  const handleCompositionEnd = useCallback((next: string) => {
    composing.current = false;
    setDraft(next);
  }, []);

  const clear = useCallback(() => {
    setDraft("");
    if (value) onSearch("");
  }, [onSearch, value]);

  return {
    draft,
    setDraft,
    handleCompositionStart,
    handleCompositionEnd,
    clear,
  };
}
