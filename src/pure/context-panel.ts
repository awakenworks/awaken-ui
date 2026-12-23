export type ContextRowStatus =
  | "connected"
  | "attention"
  | "disconnected"
  | "loading"
  | "unknown";

export interface ContextPanelAction {
  readonly label: string;
  readonly href?: string | undefined;
  readonly onClick?: (() => void) | undefined;
}

export interface ContextPanelBlocker {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly action?: ContextPanelAction | undefined;
}

export interface ContextPanelRow {
  readonly id: string;
  readonly label: string;
  readonly value?: string | undefined;
  readonly status?: ContextRowStatus | undefined;
  readonly detail?: string | undefined;
  /** Optional causal hint explaining which root blocker this item unblocks or depends on. */
  readonly causalHint?: string | undefined;
  /** Optional safe destination href; enables native link navigation (right-click, new tab). */
  readonly href?: string | undefined;
  readonly onOpen?: (() => void) | undefined;
}

export interface ContextPanelGroupError {
  readonly title?: string | undefined;
  readonly body: string;
  readonly onRetry: () => void;
  readonly retryLabel?: string | undefined;
}

export interface ContextPanelGroup {
  readonly id: string;
  readonly title: string;
  readonly rows: readonly ContextPanelRow[];
  readonly emptyLabel?: string | undefined;
  readonly error?: ContextPanelGroupError | undefined;
  readonly manageAction?: ContextPanelAction | undefined;
}

export interface ContextPanelSummary {
  readonly hasBlockers: boolean;
  readonly attentionCount: number;
  readonly unknownCount: number;
  readonly needsFocus: boolean;
  readonly worstStatus: "blocked" | "attention" | "unknown" | "ok";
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

/**
 * Computes a truthful aggregate readiness summary across optional blockers,
 * flat rows, and grouped rows without assuming connectivity when reads fail.
 */
export function summarizeContextPanel(input: {
  readonly blockers?: readonly ContextPanelBlocker[] | undefined;
  readonly rows?: readonly ContextPanelRow[] | undefined;
  readonly groups?: readonly ContextPanelGroup[] | undefined;
}): ContextPanelSummary {
  const hasBlockers = Boolean(input.blockers?.length);
  const allRows: ContextPanelRow[] = [
    ...(input.rows ?? []),
    ...(input.groups ?? []).flatMap((group) => group.rows),
  ];
  let attentionCount = 0;
  let unknownCount = 0;
  for (const row of allRows) {
    if (row.status === "attention") attentionCount += 1;
    else if (row.status === "unknown") unknownCount += 1;
  }
  const hasGroupError = Boolean(input.groups?.some((group) => Boolean(group.error)));
  if (hasGroupError) unknownCount += 1;

  const needsFocus = hasBlockers || attentionCount > 0 || unknownCount > 0;
  const worstStatus = hasBlockers
    ? "blocked"
    : attentionCount > 0
      ? "attention"
      : unknownCount > 0
        ? "unknown"
        : "ok";

  return {
    hasBlockers,
    attentionCount,
    unknownCount,
    needsFocus,
    worstStatus,
  };
}
