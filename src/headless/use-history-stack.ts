import { useCallback, useEffect, useRef, useState } from "react";
import {
  canRedoHistory,
  canUndoHistory,
  createHistoryStack,
  pushHistory,
  redoHistory,
  replacePresentHistory,
  resetHistory,
  undoHistory,
  type HistoryStack,
} from "../pure/history-stack.js";

export interface UseHistoryStackOptions<T> {
  /** Maximum number of undo steps retained. Defaults to `50`. */
  readonly maxDepth?: number | undefined;
  /** Custom equality predicate to ignore no-op pushes. Defaults to `Object.is`. */
  readonly equals?: ((a: T, b: T) => boolean) | undefined;
  /**
   * Bind window keyboard shortcuts (`Mod+Z` -> undo, `Mod+Shift+Z` / `Ctrl+Y` -> redo).
   * Ignored while focus is inside editable text inputs. Defaults to `false`.
   */
  readonly bindKeyboardShortcuts?: boolean | undefined;
}

export interface UseHistoryStackResult<T> {
  readonly state: T;
  readonly stack: HistoryStack<T>;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly push: (next: T | ((current: T) => T)) => void;
  readonly replacePresent: (next: T | ((current: T) => T)) => void;
  readonly undo: () => void;
  readonly redo: () => void;
  readonly reset: (next: T) => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

/**
 * Product-neutral undo/redo state controller backed by `@awaken/ui/pure`
 * `HistoryStack`. Supports live preview updates (`replacePresent`) during
 * pointer drags and opt-in `Mod+Z` / `Mod+Shift+Z` / `Ctrl+Y` shortcuts.
 */
export function useHistoryStack<T>(
  initial: T | (() => T),
  options?: UseHistoryStackOptions<T>,
): UseHistoryStackResult<T> {
  const maxDepth = options?.maxDepth;
  const equalsRef = useRef(options?.equals);
  equalsRef.current = options?.equals;
  const bindShortcuts = options?.bindKeyboardShortcuts ?? false;

  const [stack, setStack] = useState<HistoryStack<T>>(() =>
    createHistoryStack(
      typeof initial === "function" ? (initial as () => T)() : initial,
      { maxDepth },
    ),
  );

  const push = useCallback((next: T | ((current: T) => T)) => {
    setStack((current) => {
      const resolved =
        typeof next === "function"
          ? (next as (prev: T) => T)(current.present)
          : next;
      return pushHistory(current, resolved, { equals: equalsRef.current });
    });
  }, []);

  const replacePresent = useCallback((next: T | ((current: T) => T)) => {
    setStack((current) => {
      const resolved =
        typeof next === "function"
          ? (next as (prev: T) => T)(current.present)
          : next;
      return replacePresentHistory(current, resolved);
    });
  }, []);

  const undo = useCallback(() => {
    setStack((current) => undoHistory(current));
  }, []);

  const redo = useCallback(() => {
    setStack((current) => redoHistory(current));
  }, []);

  const reset = useCallback((next: T) => {
    setStack((current) => resetHistory(current, next));
  }, []);

  useEffect(() => {
    if (!bindShortcuts || typeof window === "undefined") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || isEditableTarget(event.target)) return;
      const mod = event.metaKey || event.ctrlKey;
      if (!mod || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if ((key === "z" && event.shiftKey) || (key === "y" && event.ctrlKey && !event.metaKey)) {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bindShortcuts, redo, undo]);

  return {
    state: stack.present,
    stack,
    canUndo: canUndoHistory(stack),
    canRedo: canRedoHistory(stack),
    push,
    replacePresent,
    undo,
    redo,
    reset,
  };
}
