import { useCallback, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog } from "@base-ui/react/dialog";

export const HeadlessDialog = Dialog;
export const HeadlessAlertDialog = AlertDialog;

/** One package-owned refusal contract for all modal presentations. The
 * existing engine must not process focus/dismissal for a declined transition. */
type PopupRef = { readonly current: HTMLElement | null };

export function modalOpenChange(callback: (open: boolean) => unknown, options: {
  readonly allowsEscape?: boolean;
  readonly escapeWithin?: PopupRef | undefined;
} = {}) {
  return (open: boolean, details: {
    cancel: () => void;
    reason?: string;
    event?: { readonly target: EventTarget | null };
  }) => {
    if (!open && details.reason === "escape-key") {
      const target = details.event?.target;
      if (options.allowsEscape === false || (options.escapeWithin
        && (!(target instanceof Node) || !options.escapeWithin.current?.contains(target)))) {
        details.cancel();
        return;
      }
    }
    if (callback(open) === false) details.cancel();
  };
}

/** The engine's initial-focus lifecycle follows open, not a modal change.
 * Normalize only an already-open dock becoming modal; ordinary opening and
 * every dismissal/restoration remain with that same headless engine. */
export function useModalPresentationFocus(open: boolean, modal: boolean, popup: PopupRef) {
  const previous = useRef({ open, modal });
  const coveredByModal = useCallback(() => {
    // Only normalize a still-open dock becoming modal. Already-modal popup
    // nesting remains entirely with the existing engine's normal lifecycle.
    if (!open || !modal || !previous.current.open || previous.current.modal || typeof document === "undefined") return false;
    const node = popup.current;
    const owner = node?.ownerDocument ?? document;
    return [...owner.querySelectorAll('[aria-modal="true"]')].some(peer =>
      peer !== node && !peer.contains(node) && !node?.contains(peer) && !peer.closest("[hidden]"));
  }, [open, modal, popup]);
  const subscribe = useCallback((notify: () => void) => {
    if (!open || !modal || typeof document === "undefined") return () => undefined;
    const owner = popup.current?.ownerDocument ?? document;
    const observer = new MutationObserver(notify);
    observer.observe(owner, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-modal", "hidden"] });
    return () => observer.disconnect();
  }, [open, modal, popup]);
  const higherModal = useSyncExternalStore(subscribe, coveredByModal, () => false);
  const effectiveModal = modal && !higherModal;
  const origin = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const was = previous.current;
    previous.current = { open, modal: effectiveModal };
    if (!was.open && open) origin.current = null;
    const node = popup.current;
    if (was.open && open && !was.modal && effectiveModal && node
      && !node.contains(node.ownerDocument.activeElement)) {
      const active = node.ownerDocument.activeElement;
      // A higher modal keeps its focus boundary during a responsive change.
      // It is neither this dock's origin nor a target for this popup to steal.
      const focusedPopup = active instanceof Element ? active.closest('[role="dialog"], [role="alertdialog"]') : null;
      if (focusedPopup && focusedPopup !== node && !node.contains(focusedPopup)) return;
      origin.current = active instanceof HTMLElement ? active : null;
      node.focus({ preventScroll: true });
    }
  }, [open, effectiveModal, popup]);
  return { origin, modal: effectiveModal };
}
