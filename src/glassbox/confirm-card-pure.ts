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
