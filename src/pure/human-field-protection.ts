export type HumanFieldProtectionEntry = {
  readonly allowAiOverwrite: boolean;
  readonly humanEdited: boolean;
  readonly boundValue: string;
};

export type HumanFieldPatchResult<K extends string> = {
  readonly applied: Partial<Record<K, string>>;
  readonly protectedKeys: readonly K[];
};

/**
 * Pure headless evaluator: decides whether an AI proposal may overwrite a field
 * given the recorded consent state and the live value currently in the form.
 */
export function canOverwriteField(
  entry: HumanFieldProtectionEntry | undefined,
  currentValue: string,
): boolean {
  if (!entry) return true;
  // Value-bound check: if the human modified the field after granting consent,
  // prior consent is synchronously invalidated.
  if (entry.boundValue !== currentValue) return false;
  return entry.allowAiOverwrite;
}

/**
 * Pure headless AI patch filter: splits a proposed AI field update into
 * permitted fields (`applied`) and human-protected fields (`protectedKeys`).
 */
export function filterProtectedAiPatch<K extends string>(
  proposal: Partial<Record<K, string | undefined>>,
  currentValues: Record<K, string>,
  entries: Readonly<Record<string, HumanFieldProtectionEntry>>,
): HumanFieldPatchResult<K> {
  const applied: Partial<Record<K, string>> = {};
  const protectedKeys: K[] = [];
  for (const [rawKey, value] of Object.entries(proposal) as [K, string | undefined][]) {
    if (value === undefined) continue;
    if (canOverwriteField(entries[rawKey], currentValues[rawKey] ?? "")) {
      applied[rawKey] = value;
    } else {
      protectedKeys.push(rawKey);
    }
  }
  return { applied, protectedKeys };
}
