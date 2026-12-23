import { useCallback, useRef, useState } from "react";
import {
  canOverwriteField,
  filterProtectedAiPatch,
  type HumanFieldPatchResult,
  type HumanFieldProtectionEntry,
} from "../pure/human-field-protection.js";

export {
  canOverwriteField,
  filterProtectedAiPatch,
  type HumanFieldPatchResult,
  type HumanFieldProtectionEntry,
};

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
