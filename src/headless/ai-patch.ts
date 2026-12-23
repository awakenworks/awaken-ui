import { useCallback, useMemo, useState } from "react";
import {
  buildPatchUndoSnapshot,
  computeInlineDiffSegments,
  isPatchBlocked,
  resolveInitialPatchSelection,
  stripBoundedContextBlock,
  type AiAssistPreset,
  type AiFieldPatch,
  type AiPatchGuardrail,
  type AiPatchGuardrailSeverity,
  type AiPatchProposal,
  type InlineDiffSegment,
  type InlineDiffSegmentKind,
} from "../pure/ai-patch.js";

export {
  buildPatchUndoSnapshot,
  computeInlineDiffSegments,
  isPatchBlocked,
  resolveInitialPatchSelection,
  stripBoundedContextBlock,
  type AiAssistPreset,
  type AiFieldPatch,
  type AiPatchGuardrail,
  type AiPatchGuardrailSeverity,
  type AiPatchProposal,
  type InlineDiffSegment,
  type InlineDiffSegmentKind,
};

export type AiPatchSessionStatus =
  | "idle"
  | "streaming"
  | "reviewing"
  | "applied"
  | "error";

export type AiPatchUndoSnapshot<TKey extends string = string> = {
  readonly proposalId: string;
  readonly appliedCount: number;
  readonly appliedFields: readonly TKey[];
  readonly previousValues: Readonly<Partial<Record<TKey, string>>>;
};

export type UseAiPatchSessionOptions<TKey extends string = string> = {
  readonly proposal?: AiPatchProposal<TKey> | null | undefined;
  readonly streaming?: boolean | undefined;
  readonly error?: string | null | undefined;
  readonly getCurrentValues?: (() => Readonly<Partial<Record<TKey, string>>>) | undefined;
  readonly onApply?: (
    appliedValues: Readonly<Partial<Record<TKey, string>>>,
    patches: readonly AiFieldPatch<TKey>[],
  ) => void;
  readonly onUndo?: (
    previousValues: Readonly<Partial<Record<TKey, string>>>,
    snapshot: AiPatchUndoSnapshot<TKey>,
  ) => void;
  readonly onRefine?: ((instruction: string) => void) | undefined;
  readonly onDismiss?: (() => void) | undefined;
};

export type UseAiPatchSessionResult<TKey extends string = string> = {
  readonly status: AiPatchSessionStatus;
  readonly proposal: AiPatchProposal<TKey> | null;
  readonly selectedFields: readonly TKey[];
  readonly selectedSet: ReadonlySet<TKey>;
  readonly selectedPatches: readonly AiFieldPatch<TKey>[];
  readonly selectedCount: number;
  readonly allSelected: boolean;
  readonly undoSnapshot: AiPatchUndoSnapshot<TKey> | null;
  readonly refinementCount: number;
  readonly error: string | null;
  readonly isSelected: (field: TKey) => boolean;
  readonly toggleField: (field: TKey) => void;
  readonly selectAll: () => void;
  readonly clearAll: () => void;
  readonly applySelected: (
    currentValuesOverride?: Readonly<Partial<Record<TKey, string>>>,
  ) => Readonly<Partial<Record<TKey, string>>> | null;
  readonly undoLastApply: () => Readonly<Partial<Record<TKey, string>>> | null;
  readonly clearUndo: () => void;
  readonly submitRefinement: (instruction: string) => boolean;
  readonly dismiss: () => void;
  readonly reset: () => void;
};

type SelectionOverrides<TKey extends string> = {
  readonly proposalId: string;
  readonly map: Readonly<Partial<Record<TKey, boolean>>>;
};

/**
 * Headless state machine for single-field or multi-field AI patch proposals:
 * - Tracks per-field selection (toggle, selectAll, clearAll) scoped to each proposal ID.
 * - Captures an exact undo snapshot on apply and restores it on `undoLastApply`.
 * - Tracks iterative refinement count and lifecycle status (`idle | streaming | reviewing | applied | error`).
 */
export function useAiPatchSession<TKey extends string = string>({
  proposal: rawProposal = null,
  streaming = false,
  error: rawError = null,
  getCurrentValues,
  onApply,
  onUndo,
  onRefine,
  onDismiss,
}: UseAiPatchSessionOptions<TKey> = {}): UseAiPatchSessionResult<TKey> {
  const proposal = rawProposal ?? null;
  const error = rawError && rawError.length > 0 ? rawError : null;
  const proposalId = proposal?.id ?? null;

  const [selectionOverrides, setSelectionOverrides] = useState<SelectionOverrides<TKey> | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<AiPatchUndoSnapshot<TKey> | null>(null);
  const [appliedProposalId, setAppliedProposalId] = useState<string | null>(null);
  const [dismissedProposalId, setDismissedProposalId] = useState<string | null>(null);
  const [refinementCount, setRefinementCount] = useState(0);

  const activeOverrides = useMemo<Readonly<Partial<Record<TKey, boolean>>>>(() => {
    if (!proposalId || !selectionOverrides || selectionOverrides.proposalId !== proposalId) {
      return {} as Readonly<Partial<Record<TKey, boolean>>>;
    }
    return selectionOverrides.map;
  }, [proposalId, selectionOverrides]);

  const blockedFields = useMemo<ReadonlySet<TKey>>(() => {
    if (!proposal) return new Set();
    const blocked = new Set<TKey>();
    for (const patch of proposal.patches) {
      if (isPatchBlocked(patch)) blocked.add(patch.field);
    }
    return blocked;
  }, [proposal]);

  const selectedFields = useMemo<readonly TKey[]>(() => {
    if (!proposal) return [];
    const defaultSet = new Set(resolveInitialPatchSelection(proposal.patches));
    const result: TKey[] = [];
    const seen = new Set<TKey>();
    for (const patch of proposal.patches) {
      if (seen.has(patch.field)) continue;
      seen.add(patch.field);
      if (blockedFields.has(patch.field)) continue;
      const override = activeOverrides[patch.field];
      const checked = override !== undefined ? override : defaultSet.has(patch.field);
      if (checked) result.push(patch.field);
    }
    return result;
  }, [activeOverrides, blockedFields, proposal]);

  const selectedSet = useMemo<ReadonlySet<TKey>>(() => new Set(selectedFields), [selectedFields]);

  const selectedPatches = useMemo<readonly AiFieldPatch<TKey>[]>(() => {
    if (!proposal) return [];
    return proposal.patches.filter(
      (patch) => !isPatchBlocked(patch) && selectedSet.has(patch.field),
    );
  }, [proposal, selectedSet]);

  const uniqueFieldCount = useMemo(() => {
    if (!proposal) return 0;
    const selectable = new Set<TKey>();
    for (const patch of proposal.patches) {
      if (!isPatchBlocked(patch)) selectable.add(patch.field);
    }
    return selectable.size;
  }, [proposal]);

  const status: AiPatchSessionStatus = useMemo(() => {
    if (streaming) return "streaming";
    if (error) return "error";
    if (undoSnapshot && (!proposalId || appliedProposalId === proposalId)) {
      return "applied";
    }
    if (proposal && proposal.patches.length > 0 && dismissedProposalId !== proposal.id) {
      return "reviewing";
    }
    return "idle";
  }, [appliedProposalId, dismissedProposalId, error, proposal, proposalId, streaming, undoSnapshot]);

  const isSelected = useCallback((field: TKey) => selectedSet.has(field), [selectedSet]);

  const toggleField = useCallback(
    (field: TKey) => {
      if (!proposalId || blockedFields.has(field)) return;
      const currentlySelected = selectedSet.has(field);
      setSelectionOverrides((prev) => {
        const base =
          prev && prev.proposalId === proposalId
            ? prev.map
            : ({} as Readonly<Partial<Record<TKey, boolean>>>);
        const nextMap: Partial<Record<TKey, boolean>> = { ...base };
        nextMap[field] = !currentlySelected;
        return {
          proposalId,
          map: nextMap,
        };
      });
    },
    [blockedFields, proposalId, selectedSet],
  );

  const selectAll = useCallback(() => {
    if (!proposal) return;
    const map: Partial<Record<TKey, boolean>> = {};
    for (const patch of proposal.patches) {
      if (!isPatchBlocked(patch)) {
        map[patch.field] = true;
      }
    }
    setSelectionOverrides({ proposalId: proposal.id, map });
  }, [proposal]);

  const clearAll = useCallback(() => {
    if (!proposal) return;
    const map: Partial<Record<TKey, boolean>> = {};
    for (const patch of proposal.patches) {
      map[patch.field] = false;
    }
    setSelectionOverrides({ proposalId: proposal.id, map });
  }, [proposal]);

  const applySelected = useCallback(
    (currentValuesOverride?: Readonly<Partial<Record<TKey, string>>>) => {
      if (!proposal || selectedPatches.length === 0) return null;
      const currentValues: Readonly<Partial<Record<TKey, string>>> =
        currentValuesOverride ?? getCurrentValues?.() ?? ({} as Readonly<Partial<Record<TKey, string>>>);
      const previousValues = buildPatchUndoSnapshot(currentValues, selectedPatches);
      const appliedValues: Partial<Record<TKey, string>> = {};
      const appliedFields: TKey[] = [];
      for (const patch of selectedPatches) {
        appliedValues[patch.field] = patch.after;
        appliedFields.push(patch.field);
      }
      const nextSnapshot: AiPatchUndoSnapshot<TKey> = {
        proposalId: proposal.id,
        appliedCount: selectedPatches.length,
        appliedFields,
        previousValues,
      };
      setUndoSnapshot(nextSnapshot);
      setAppliedProposalId(proposal.id);
      setDismissedProposalId(null);
      onApply?.(appliedValues, selectedPatches);
      return appliedValues;
    },
    [getCurrentValues, onApply, proposal, selectedPatches],
  );

  const undoLastApply = useCallback(() => {
    if (!undoSnapshot) return null;
    const snapshot = undoSnapshot;
    setUndoSnapshot(null);
    setAppliedProposalId(null);
    setDismissedProposalId(snapshot.proposalId);
    onUndo?.(snapshot.previousValues, snapshot);
    return snapshot.previousValues;
  }, [onUndo, undoSnapshot]);

  const clearUndo = useCallback(() => {
    setUndoSnapshot(null);
    setAppliedProposalId(null);
  }, []);

  const submitRefinement = useCallback(
    (instruction: string) => {
      const trimmed = instruction.trim();
      if (!trimmed) return false;
      setRefinementCount((count) => count + 1);
      setDismissedProposalId(null);
      onRefine?.(trimmed);
      return true;
    },
    [onRefine],
  );

  const dismiss = useCallback(() => {
    if (proposalId) {
      setDismissedProposalId(proposalId);
    }
    onDismiss?.();
  }, [onDismiss, proposalId]);

  const reset = useCallback(() => {
    setSelectionOverrides(null);
    setUndoSnapshot(null);
    setAppliedProposalId(null);
    setDismissedProposalId(null);
    setRefinementCount(0);
  }, []);

  return {
    status,
    proposal,
    selectedFields,
    selectedSet,
    selectedPatches,
    selectedCount: selectedFields.length,
    allSelected: uniqueFieldCount > 0 && selectedFields.length === uniqueFieldCount,
    undoSnapshot,
    refinementCount,
    error,
    isSelected,
    toggleField,
    selectAll,
    clearAll,
    applySelected,
    undoLastApply,
    clearUndo,
    submitRefinement,
    dismiss,
    reset,
  };
}
