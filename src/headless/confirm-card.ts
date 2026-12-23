import { useEffect, useMemo, useRef, type RefObject } from "react";
import {
  deriveConfirmCardState,
  filterEffectiveDiffRows,
  toneForConfirmState,
  type ConfirmCardState,
  type ConfirmCardTone,
  type ConfirmDiffRow,
} from "../pure/confirm-card.js";

export {
  deriveConfirmCardState,
  filterEffectiveDiffRows,
  toneForConfirmState,
  type ConfirmCardState,
  type ConfirmCardTone,
  type ConfirmDiffRow,
};

export type UseConfirmCardOptions = {
  readonly state: ConfirmCardState;
  readonly changes?: readonly ConfirmDiffRow[] | undefined;
  readonly dirtyAfterPreview?: boolean | undefined;
  readonly autoFocusOnSettlement?: boolean | undefined;
};

export type UseConfirmCardResult = {
  readonly regionRef: RefObject<HTMLElement | null>;
  readonly tone: ConfirmCardTone;
  readonly effectiveChanges: readonly ConfirmDiffRow[];
  readonly showSourceColumn: boolean;
  readonly showEditColumn: boolean;
  readonly canConfirm: boolean;
  readonly isSettled: boolean;
  readonly regionProps: {
    readonly tabIndex: -1;
    readonly role: "region";
    readonly "data-state": ConfirmCardState;
  };
};

/**
 * Headless controller for the 7-state ConfirmCard protocol:
 * computes effective diff rows, column visibility, confirmation gate,
 * and automatic accessibility focus on terminal/exceptional state transitions.
 */
export function useConfirmCard({
  state,
  changes = [],
  dirtyAfterPreview = false,
  autoFocusOnSettlement = true,
}: UseConfirmCardOptions): UseConfirmCardResult {
  const regionRef = useRef<HTMLElement | null>(null);
  const previousState = useRef(state);

  useEffect(() => {
    if (
      autoFocusOnSettlement
      && previousState.current !== state
      && (state === "applied" || state === "stale" || state === "unknown" || state === "forbidden")
    ) {
      regionRef.current?.focus();
    }
    previousState.current = state;
  }, [autoFocusOnSettlement, state]);

  const effectiveChanges = useMemo(() => filterEffectiveDiffRows(changes), [changes]);
  const showSourceColumn = useMemo(
    () => effectiveChanges.some((row) => Boolean(row.source)),
    [effectiveChanges],
  );
  const showEditColumn = useMemo(
    () => state === "preview" && effectiveChanges.some((row) => Boolean(row.onEdit)),
    [effectiveChanges, state],
  );

  return {
    regionRef,
    tone: toneForConfirmState(state),
    effectiveChanges,
    showSourceColumn,
    showEditColumn,
    canConfirm: state === "preview" && !dirtyAfterPreview,
    isSettled: state === "applied" || state === "cancelled",
    regionProps: {
      tabIndex: -1,
      role: "region",
      "data-state": state,
    },
  };
}
