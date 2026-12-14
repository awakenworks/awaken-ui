export type ContextRowStatus =
  | "connected"
  | "attention"
  | "disconnected"
  | "loading"
  | "unknown";

export interface ContextPanelRow {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly status?: ContextRowStatus | undefined;
  readonly detail?: string | undefined;
  /** Optional causal hint explaining which root blocker this item unblocks or depends on. */
  readonly causalHint?: string | undefined;
  /** Optional safe destination href; enables native link navigation (right-click, new tab). */
  readonly href?: string | undefined;
  readonly onOpen?: (() => void) | undefined;
}

/**
 * Pure deterministic ordering: rows needing `attention` surface first, followed by
 * `unknown` (unverified reads), while remaining rows preserve their authored order.
 */
export function orderContextRows(rows: readonly ContextPanelRow[]): readonly ContextPanelRow[] {
  const priority = (status: ContextRowStatus | undefined): number => {
    if (status === "attention") return 0;
    if (status === "unknown") return 1;
    return 2;
  };
  return [...rows].sort((a, b) => priority(a.status) - priority(b.status));
}
