import { useEffect, useRef, useState, type RefObject } from "react";

export type AdaptivePresentation = "inline" | "overlay";

/**
 * Pure headless media-query subscription hook with SSR/jsdom safety.
 */
export function useMediaQuery(queryText: string, defaultMatches = false): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(queryText).matches
      : defaultMatches,
  );

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(queryText);
    const sync = () => setMatches(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, [queryText]);

  return matches;
}

export type UseAdaptiveDetailPanelOptions = {
  readonly open: boolean;
  /** CSS media query selecting inline side-by-side mode (default: `(min-width: 72rem)`). */
  readonly inlineMediaQuery?: string | undefined;
  /** Explicit override for inline mode (useful in tests or container-driven layouts). */
  readonly forcePresentation?: AdaptivePresentation | undefined;
  readonly restoreFocusTo?: RefObject<HTMLElement | null> | undefined;
  readonly fallbackFocusTo?: RefObject<HTMLElement | null> | undefined;
};

export type UseAdaptiveDetailPanelResult = {
  readonly presentation: AdaptivePresentation;
  readonly isInline: boolean;
  readonly effectiveRestoreFocusTo: RefObject<HTMLElement | null>;
  readonly inlineContainerRef: RefObject<HTMLElement | null>;
};

/**
 * Headless controller for AdaptiveDetailPanel:
 * Coordinates wide-viewport inline vs narrow-viewport overlay presentation
 * and resolves a live focus-restoration target (falling back when the opener
 * has unmounted due to pagination or list mutation).
 */
export function useAdaptiveDetailPanel({
  open,
  inlineMediaQuery = "(min-width: 72rem)",
  forcePresentation,
  restoreFocusTo,
  fallbackFocusTo,
}: UseAdaptiveDetailPanelOptions): UseAdaptiveDetailPanelResult {
  const matchesInline = useMediaQuery(inlineMediaQuery, false);
  const presentation: AdaptivePresentation = forcePresentation ?? (matchesInline ? "inline" : "overlay");
  const inlineContainerRef = useRef<HTMLElement | null>(null);
  const resolvedFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const opener = restoreFocusTo?.current;
    if (opener && opener.isConnected) {
      resolvedFocusRef.current = opener;
    } else {
      resolvedFocusRef.current = fallbackFocusTo?.current ?? null;
    }
  }, [fallbackFocusTo, open, restoreFocusTo]);

  // Re-evaluate live connection on every render so closing resolves to a connected element.
  const currentOpener = restoreFocusTo?.current;
  resolvedFocusRef.current =
    currentOpener && currentOpener.isConnected
      ? currentOpener
      : (fallbackFocusTo?.current ?? null);

  return {
    presentation,
    isInline: presentation === "inline",
    effectiveRestoreFocusTo: resolvedFocusRef,
    inlineContainerRef,
  };
}
