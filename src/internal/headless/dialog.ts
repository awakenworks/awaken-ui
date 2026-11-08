import { useLayoutEffect, useRef } from "react";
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
  const origin = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const was = previous.current;
    previous.current = { open, modal };
    if (!was.open && open) origin.current = null;
    const node = popup.current;
    if (was.open && open && !was.modal && modal && node
      && !node.contains(node.ownerDocument.activeElement)) {
      const active = node.ownerDocument.activeElement;
      origin.current = active instanceof HTMLElement ? active : null;
      node.focus({ preventScroll: true });
    }
  }, [open, modal, popup]);
  return origin;
}
