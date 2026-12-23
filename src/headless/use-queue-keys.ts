import { useEffect } from "react";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

function hasOpenModal(): boolean {
  if (typeof document === "undefined") return false;
  return Boolean(document.querySelector('[role="dialog"][aria-modal="true"], dialog[open]'));
}

export interface UseQueueKeysOptions {
  readonly ids: readonly string[];
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
  readonly onOpen?: ((id: string) => void) | undefined;
  readonly onClose?: (() => void) | undefined;
  readonly disabled?: boolean | undefined;
}

/**
 * Pure headless keyboard stepping hook for triage queues (`J`/`K`, `ArrowDown`/`ArrowUp`,
 * `Enter`/`O` to open, `Escape` to close). Automatically pauses while typing in editable
 * controls, pressing Enter on a focused link/button, or while a modal dialog is open.
 */
export function useQueueKeys({
  ids,
  selectedId,
  onSelect,
  onOpen,
  onClose,
  disabled = false,
}: UseQueueKeysOptions): void {
  useEffect(() => {
    if (disabled || !ids.length) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target) || hasOpenModal()) return;

      const key = event.key;
      const lower = key.toLocaleLowerCase();
      const index = selectedId ? ids.indexOf(selectedId) : -1;

      if (lower === "j" || key === "ArrowDown") {
        event.preventDefault();
        const nextIndex = index < 0 ? 0 : Math.min(index + 1, ids.length - 1);
        const nextId = ids[nextIndex];
        if (nextId) onSelect(nextId);
      } else if (lower === "k" || key === "ArrowUp") {
        event.preventDefault();
        const prevIndex = index <= 0 ? 0 : index - 1;
        const prevId = ids[prevIndex];
        if (prevId) onSelect(prevId);
      } else if ((key === "Enter" || lower === "o") && selectedId && onOpen) {
        if (event.target instanceof HTMLElement && event.target.closest("a, button")) return;
        event.preventDefault();
        onOpen(selectedId);
      } else if (key === "Escape" && selectedId && onClose) {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disabled, ids, onClose, onOpen, onSelect, selectedId]);
}
