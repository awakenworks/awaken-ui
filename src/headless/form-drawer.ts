import { useCallback, useState } from "react";

export interface UseDirtyOverlayGuardOptions {
  readonly dirty: boolean;
  /** When true (e.g. submission in flight), all dismissal requests are blocked. */
  readonly locked?: boolean | undefined;
  readonly onClose: () => void;
}

export interface UseDirtyOverlayGuardResult {
  readonly confirmingDiscard: boolean;
  /** Attempt dismissal; returns `true` if closed immediately, `false` if intercepted/locked. */
  readonly requestClose: () => boolean;
  /** Confirm discarding unsaved edits and close immediately. */
  readonly confirmDiscard: () => void;
  /** Cancel discard prompt and return to editing. */
  readonly cancelDiscard: () => void;
  /** Clear any armed discard prompt (e.g. after save completes). */
  readonly reset: () => void;
}

/**
 * Headless guard for modal drawers/dialogs hosting editable forms:
 * - Cleanly closes when `!dirty`.
 * - Blocks dismissal while `locked` (e.g. async save in progress).
 * - Intercepts accidental backdrop/Escape/Cancel dismissal when `dirty` and arms
 *   an explicit inline discard confirmation instead of using `window.confirm`.
 */
export function useDirtyOverlayGuard({
  dirty,
  locked = false,
  onClose,
}: UseDirtyOverlayGuardOptions): UseDirtyOverlayGuardResult {
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  const requestClose = useCallback((): boolean => {
    if (locked) return false;
    if (!dirty) {
      setConfirmingDiscard(false);
      onClose();
      return true;
    }
    setConfirmingDiscard(true);
    return false;
  }, [dirty, locked, onClose]);

  const confirmDiscard = useCallback(() => {
    if (locked) return;
    setConfirmingDiscard(false);
    onClose();
  }, [locked, onClose]);

  const cancelDiscard = useCallback(() => {
    setConfirmingDiscard(false);
  }, []);

  const reset = useCallback(() => {
    setConfirmingDiscard(false);
  }, []);

  return {
    confirmingDiscard,
    requestClose,
    confirmDiscard,
    cancelDiscard,
    reset,
  };
}
