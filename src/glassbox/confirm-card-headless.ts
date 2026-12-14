import { useEffect, useMemo, useRef, type RefObject } from "react";
import type { FrozenCommandStatus } from "../hooks/use-frozen-command.js";

export type ConfirmCardState =
  | "preview"
  | "confirming"
  | "applied"
  | "stale"
  | "unknown"
  | "forbidden"
  | "cancelled";

export type ConfirmDiffRow = {
  readonly key: string;
  readonly label: string;
  readonly before?: string | null | undefined;
  readonly after: string;
  readonly source?: string | undefined;
  readonly onEdit?: (() => void) | undefined;
};

export type ConfirmCardTone = "neutral" | "info" | "success" | "warning" | "danger";

/**
 * Pure headless projection: filters out equivalent unchanged rows while
 * preserving meaningful changes (including `"0"` or `"false"`).
 */
export function filterEffectiveDiffRows(
  rows: readonly ConfirmDiffRow[],
): readonly ConfirmDiffRow[] {
  return rows.filter((row) => (row.before ?? "") !== row.after);
}

/**
 * Pure headless mapper from `useFrozenCommand` status + optional refusal code
 * onto the canonical 7-state ConfirmCard lifecycle.
 */
export function deriveConfirmCardState(input: {
  readonly commandStatus: FrozenCommandStatus;
  readonly cancelled?: boolean;
  readonly refusalKind?: "stale" | "forbidden" | "other";
}): ConfirmCardState {
  if (input.cancelled) return "cancelled";
  switch (input.commandStatus) {
    case "pending":
      return "confirming";
    case "succeeded":
      return "applied";
    case "unknown":
      return "unknown";
    case "refused":
      if (input.refusalKind === "stale") return "stale";
      if (input.refusalKind === "forbidden") return "forbidden";
      return "preview";
    case "idle":
    default:
      return "preview";
  }
}

export function toneForConfirmState(state: ConfirmCardState): ConfirmCardTone {
  switch (state) {
    case "preview":
    case "confirming":
      return "info";
    case "applied":
      return "success";
    case "stale":
    case "unknown":
      return "warning";
    case "forbidden":
      return "danger";
    case "cancelled":
      return "neutral";
  }
}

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
