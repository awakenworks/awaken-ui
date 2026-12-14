import { useCallback, useEffect, useRef, useState } from "react";
import { useMediaQuery, type AdaptivePresentation } from "../overlays/adaptive-detail-panel-headless.js";

export type { AdaptivePresentation } from "../overlays/adaptive-detail-panel-headless.js";

export type IncomingDraftPrompt = {
  readonly id: string;
  readonly text: string;
};

export type UseDraftHandoffOptions = {
  readonly draft: string;
  readonly setDraft: (next: string) => void;
  readonly incomingDraft?: IncomingDraftPrompt | null;
  readonly onResolved?: () => void;
};

export type UseDraftHandoffResult = {
  readonly conflict: IncomingDraftPrompt | null;
  readonly replaceWithIncoming: () => void;
  readonly keepCurrentDraft: () => void;
};

/**
 * Headless non-destructive draft handoff state machine:
 * - If the composer is empty (or already identical), applies incoming prompt as an unsent draft.
 * - If unsent user text exists, exposes `conflict` with explicit `replaceWithIncoming` / `keepCurrentDraft`
 *   actions so external handoffs (e.g. Cmd+K) never silently overwrite user text or auto-send.
 */
export function useDraftHandoff({
  draft,
  setDraft,
  incomingDraft,
  onResolved,
}: UseDraftHandoffOptions): UseDraftHandoffResult {
  const [handledId, setHandledId] = useState<string | undefined>(undefined);
  const [conflict, setConflict] = useState<IncomingDraftPrompt | null>(null);
  const resolvedIdRef = useRef<string | undefined>(undefined);

  if (incomingDraft && incomingDraft.id !== handledId) {
    setHandledId(incomingDraft.id);
    const incomingText = incomingDraft.text.trim();
    if (!incomingText) {
      setConflict(null);
    } else if (!draft.trim() || draft.trim() === incomingText) {
      setDraft(incomingText);
      setConflict(null);
    } else {
      setConflict({ id: incomingDraft.id, text: incomingText });
    }
  }

  useEffect(() => {
    if (
      incomingDraft
      && incomingDraft.id === handledId
      && !conflict
      && resolvedIdRef.current !== incomingDraft.id
    ) {
      resolvedIdRef.current = incomingDraft.id;
      onResolved?.();
    }
  }, [conflict, handledId, incomingDraft, onResolved]);

  const replaceWithIncoming = useCallback(() => {
    if (!conflict) return;
    resolvedIdRef.current = conflict.id;
    setDraft(conflict.text);
    setConflict(null);
    onResolved?.();
  }, [conflict, onResolved, setDraft]);

  const keepCurrentDraft = useCallback(() => {
    if (!conflict) return;
    resolvedIdRef.current = conflict.id;
    setConflict(null);
    onResolved?.();
  }, [conflict, onResolved]);

  return { conflict, replaceWithIncoming, keepCurrentDraft };
}

export type UseCopilotDockOptions = {
  readonly open: boolean;
  /** Media query for desktop docked mode (default: `(min-width: 80rem)` / 1280px). */
  readonly dockMediaQuery?: string | undefined;
  /** Media query below which an auxiliary right slot should yield when docked (default: `(max-width: 105rem)` / 1680px). */
  readonly yieldAuxiliaryMediaQuery?: string | undefined;
  readonly forcePresentation?: AdaptivePresentation | undefined;
  /** Current page/context label; changing it while open records a non-destructive context switch notice. */
  readonly activeContextLabel?: string | undefined;
};

export type UseCopilotDockResult = {
  readonly presentation: AdaptivePresentation;
  readonly isDocked: boolean;
  readonly shouldYieldAuxiliarySlot: boolean;
  readonly contextSwitchLabel: string | null;
  readonly dismissContextSwitch: () => void;
};

/**
 * Headless controller for persistent non-destructive CopilotDock:
 * - Resolves docked vs overlay presentation
 * - Signals when auxiliary right-hand panes should yield width
 * - Tracks route/context switches without aborting active runs or clearing turns
 */
export function useCopilotDock({
  open,
  dockMediaQuery = "(min-width: 80rem)",
  yieldAuxiliaryMediaQuery = "(max-width: 105rem)",
  forcePresentation,
  activeContextLabel,
}: UseCopilotDockOptions): UseCopilotDockResult {
  const matchesDock = useMediaQuery(dockMediaQuery, false);
  const matchesYield = useMediaQuery(yieldAuxiliaryMediaQuery, false);
  const presentation: AdaptivePresentation = forcePresentation ?? (matchesDock ? "inline" : "overlay");
  const isDocked = open && presentation === "inline";

  const initialLabel = useRef(activeContextLabel);
  const [contextSwitchLabel, setContextSwitchLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !activeContextLabel) return;
    if (initialLabel.current && initialLabel.current !== activeContextLabel) {
      setContextSwitchLabel(activeContextLabel);
    }
    initialLabel.current = activeContextLabel;
  }, [activeContextLabel, open]);

  const dismissContextSwitch = useCallback(() => setContextSwitchLabel(null), []);

  return {
    presentation,
    isDocked,
    shouldYieldAuxiliarySlot: isDocked && matchesYield,
    contextSwitchLabel,
    dismissContextSwitch,
  };
}
