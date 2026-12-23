/**
 * Layer 0 — Pure AI patch and bounded-context utilities (`@awaken/ui/pure`).
 * Framework-agnostic, zero React/DOM/CSS dependencies.
 */

export type AiPatchGuardrailSeverity = "ok" | "warn" | "blocked";

export type AiPatchGuardrail = {
  readonly severity: AiPatchGuardrailSeverity;
  readonly message: string;
  readonly code?: string | undefined;
};

export type AiFieldPatch<TKey extends string = string> = {
  readonly field: TKey;
  readonly label: string;
  readonly before: string;
  readonly after: string;
  readonly displayBefore?: string | undefined;
  readonly displayAfter?: string | undefined;
  readonly reason?: string | undefined;
  readonly guardrail?: AiPatchGuardrail | undefined;
  readonly defaultSelected?: boolean | undefined;
};

/** Returns true when a deterministic guardrail blocks applying this patch. */
export function isPatchBlocked<TKey extends string>(
  patch: Pick<AiFieldPatch<TKey>, "guardrail">,
): boolean {
  return patch.guardrail?.severity === "blocked";
}

export type AiPatchProposal<TKey extends string = string> = {
  readonly id: string;
  readonly rationale?: string | undefined;
  readonly sourceLabel?: string | undefined;
  readonly patches: readonly AiFieldPatch<TKey>[];
};

export type AiAssistPreset = {
  readonly id: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly instruction?: string | undefined;
  readonly disabled?: boolean | undefined;
};

export type InlineDiffSegmentKind = "equal" | "added" | "removed";

export type InlineDiffSegment = {
  readonly kind: InlineDiffSegmentKind;
  readonly text: string;
};

/**
 * Resolves the initial checked field keys for a patch proposal.
 * - Guardrail-blocked patches (`guardrail.severity === "blocked"`) are never selected.
 * - Unchanged patches (`before === after`) are excluded unless explicitly opted in.
 * - Patches with `defaultSelected !== undefined` honor that preference.
 * - Otherwise, effective changes default to selected while preserving order.
 */
export function resolveInitialPatchSelection<TKey extends string>(
  patches: readonly AiFieldPatch<TKey>[],
): readonly TKey[] {
  const selected: TKey[] = [];
  const seen = new Set<TKey>();
  for (const patch of patches) {
    if (seen.has(patch.field) || isPatchBlocked(patch)) continue;
    const hasChange = patch.before !== patch.after;
    const shouldSelect =
      patch.defaultSelected !== undefined
        ? patch.defaultSelected
        : hasChange;
    if (shouldSelect) {
      seen.add(patch.field);
      selected.push(patch.field);
    }
  }
  return selected;
}

/**
 * Captures a pre-apply snapshot of current field values for the selected patches
 * so an applied changeset can be undone cleanly without clobbering untouched fields.
 */
export function buildPatchUndoSnapshot<TKey extends string>(
  currentValues: Readonly<Partial<Record<TKey, string>>>,
  selectedPatches: readonly AiFieldPatch<TKey>[],
): Partial<Record<TKey, string>> {
  const snapshot: Partial<Record<TKey, string>> = {};
  for (const patch of selectedPatches) {
    if (Object.prototype.hasOwnProperty.call(snapshot, patch.field)) continue;
    const current = currentValues[patch.field];
    snapshot[patch.field] = current !== undefined ? current : patch.before;
  }
  return snapshot;
}

const MAX_LCS_CELLS = 40_000;

function tokenizeInline(text: string): readonly string[] {
  if (text.length === 0) return [];
  return text.match(/\s+|\S+/g) ?? [text];
}

function pushMergedSegment(
  segments: InlineDiffSegment[],
  kind: InlineDiffSegmentKind,
  text: string,
): void {
  if (text.length === 0) return;
  const previous = segments[segments.length - 1];
  if (previous && previous.kind === kind) {
    segments[segments.length - 1] = { kind, text: previous.text + text };
    return;
  }
  segments.push({ kind, text });
}

/**
 * Computes word/whitespace-aware inline diff segments between `before` and `after`.
 * Falls back to common-prefix/common-suffix diffing on very large texts to keep
 * memory and runtime strictly bounded.
 */
export function computeInlineDiffSegments(
  before: string,
  after: string,
): readonly InlineDiffSegment[] {
  if (before === after) {
    return before.length === 0 ? [] : [{ kind: "equal", text: before }];
  }
  if (before.length === 0) {
    return [{ kind: "added", text: after }];
  }
  if (after.length === 0) {
    return [{ kind: "removed", text: before }];
  }

  const a = tokenizeInline(before);
  const b = tokenizeInline(after);

  let prefix = 0;
  const minLen = Math.min(a.length, b.length);
  while (prefix < minLen && a[prefix] === b[prefix]) {
    prefix += 1;
  }

  let suffix = 0;
  while (
    suffix < minLen - prefix
    && a[a.length - 1 - suffix] === b[b.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const segments: InlineDiffSegment[] = [];
  if (prefix > 0) {
    pushMergedSegment(segments, "equal", a.slice(0, prefix).join(""));
  }

  const midA = a.slice(prefix, a.length - suffix);
  const midB = b.slice(prefix, b.length - suffix);

  if (midA.length === 0) {
    pushMergedSegment(segments, "added", midB.join(""));
  } else if (midB.length === 0) {
    pushMergedSegment(segments, "removed", midA.join(""));
  } else if (midA.length * midB.length > MAX_LCS_CELLS) {
    pushMergedSegment(segments, "removed", midA.join(""));
    pushMergedSegment(segments, "added", midB.join(""));
  } else {
    const rows = midA.length + 1;
    const cols = midB.length + 1;
    const dp = new Uint32Array(rows * cols);
    for (let i = midA.length - 1; i >= 0; i -= 1) {
      for (let j = midB.length - 1; j >= 0; j -= 1) {
        if (midA[i] === midB[j]) {
          dp[i * cols + j] = (dp[(i + 1) * cols + (j + 1)] ?? 0) + 1;
        } else {
          const down = dp[(i + 1) * cols + j] ?? 0;
          const right = dp[i * cols + (j + 1)] ?? 0;
          dp[i * cols + j] = down >= right ? down : right;
        }
      }
    }

    let i = 0;
    let j = 0;
    while (i < midA.length && j < midB.length) {
      if (midA[i] === midB[j]) {
        pushMergedSegment(segments, "equal", midA[i]!);
        i += 1;
        j += 1;
      } else if ((dp[(i + 1) * cols + j] ?? 0) >= (dp[i * cols + (j + 1)] ?? 0)) {
        pushMergedSegment(segments, "removed", midA[i]!);
        i += 1;
      } else {
        pushMergedSegment(segments, "added", midB[j]!);
        j += 1;
      }
    }
    while (i < midA.length) {
      pushMergedSegment(segments, "removed", midA[i]!);
      i += 1;
    }
    while (j < midB.length) {
      pushMergedSegment(segments, "added", midB[j]!);
      j += 1;
    }
  }

  if (suffix > 0) {
    pushMergedSegment(segments, "equal", a.slice(a.length - suffix).join(""));
  }

  return segments;
}

/**
 * Strips all bounded machine-injected context blocks delimited by `startMarker`
 * and `endMarker` (inclusive) from display text without touching unmatched text.
 */
export function stripBoundedContextBlock(
  text: string,
  startMarker: string,
  endMarker: string,
): string {
  if (!text || !startMarker || !endMarker) return text;
  let result = text;
  let strippedAny = false;

  while (true) {
    const startIdx = result.indexOf(startMarker);
    if (startIdx === -1) break;
    const endIdx = result.indexOf(endMarker, startIdx + startMarker.length);
    if (endIdx === -1) break;
    const before = result.slice(0, startIdx);
    const after = result.slice(endIdx + endMarker.length);
    result = `${before}${after}`;
    strippedAny = true;
  }

  if (!strippedAny) return text;
  return result.replace(/\n{3,}/g, "\n\n").trim();
}
