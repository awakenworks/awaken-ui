import { useCallback, useRef, useState } from "react";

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

/**
 * Value-bound human-edit protection hook for AI-assisted authoring forms.
 * Editing any field revokes AI overwrite consent for that field so streamed or
 * re-proposed AI drafts never silently clobber human edits.
 */
export function useHumanFieldProtection<K extends string>(
  initialValues: Record<K, string>,
) {
  const baseline = useRef<Record<string, string>>({ ...initialValues });
  const [fields, setFields] = useState<Record<string, HumanFieldProtectionEntry>>(() => {
    const entries: Record<string, HumanFieldProtectionEntry> = {};
    for (const [key, value] of Object.entries(initialValues) as [string, string][]) {
      entries[key] = { allowAiOverwrite: true, humanEdited: false, boundValue: value };
    }
    return entries;
  });

  const recordHumanEdit = useCallback((key: K, nextValue: string) => {
    setFields((current) => ({
      ...current,
      [key]: {
        allowAiOverwrite: false,
        humanEdited: nextValue !== (baseline.current[key] ?? ""),
        boundValue: nextValue,
      },
    }));
  }, []);

  const setOverwriteConsent = useCallback((key: K, allowed: boolean, currentValue: string) => {
    setFields((current) => ({
      ...current,
      [key]: {
        allowAiOverwrite: allowed,
        humanEdited: current[key]?.humanEdited ?? false,
        boundValue: currentValue,
      },
    }));
  }, []);

  const canApplyAiProposal = useCallback(
    (key: K, currentValue: string): boolean => canOverwriteField(fields[key], currentValue),
    [fields],
  );

  const filterAiPatch = useCallback(
    (
      proposal: Partial<Record<K, string | undefined>>,
      currentValues: Record<K, string>,
    ): HumanFieldPatchResult<K> => filterProtectedAiPatch(proposal, currentValues, fields),
    [fields],
  );

  const isHumanProtected = useCallback(
    (key: K): boolean => {
      const entry = fields[key];
      return Boolean(entry && entry.humanEdited && !entry.allowAiOverwrite);
    },
    [fields],
  );

  const resetBaseline = useCallback((nextValues: Record<K, string>) => {
    baseline.current = { ...nextValues };
    const entries: Record<string, HumanFieldProtectionEntry> = {};
    for (const [key, value] of Object.entries(nextValues) as [string, string][]) {
      entries[key] = { allowAiOverwrite: true, humanEdited: false, boundValue: value };
    }
    setFields(entries);
  }, []);

  return {
    fields,
    recordHumanEdit,
    setOverwriteConsent,
    canApplyAiProposal,
    filterAiPatch,
    isHumanProtected,
    resetBaseline,
  };
}
