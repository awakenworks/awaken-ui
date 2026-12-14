import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  canOverwriteField,
  filterProtectedAiPatch,
  useHumanFieldProtection,
} from "./use-human-field-protection.js";

/**
 * Cause/Effect Decision Table for useHumanFieldProtection:
 * - HP-1: Untouched or undeclared field -> AI overwrite allowed
 * - HP-2: Human edits field away from baseline -> protected, excluded from AI patch
 * - HP-3: Human edits field back to baseline -> humanEdited=false, overwrite remains blocked until consent/reset
 * - HP-4: Explicit overwrite consent bound to value -> revoked synchronously if value changes
 * - HP-5: Undefined proposal entries skipped; resetBaseline restores clean consent state
 */
describe("useHumanFieldProtection", () => {
  it("HP-1 & HP-4: evaluates pure field overwrite rules and value-bound revocation", () => {
    expect(canOverwriteField(undefined, "anything")).toBe(true);

    const entry = { allowAiOverwrite: true, humanEdited: true, boundValue: "v1" };
    expect(canOverwriteField(entry, "v1")).toBe(true);
    expect(canOverwriteField(entry, "v2")).toBe(false);

    const res = filterProtectedAiPatch(
      { a: "ai-a", b: "ai-b", c: undefined },
      { a: "human-a", b: "init-b", c: "init-c" },
      {
        a: { allowAiOverwrite: false, humanEdited: true, boundValue: "human-a" },
        b: { allowAiOverwrite: true, humanEdited: false, boundValue: "init-b" },
      },
    );
    expect(res.applied).toEqual({ b: "ai-b" });
    expect(res.protectedKeys).toEqual(["a"]);
  });

  it("HP-2, HP-3, HP-4, HP-5: tracks human edits, explicit consent re-grant, and baseline reset", () => {
    const { result } = renderHook(() =>
      useHumanFieldProtection({ title: "Draft", notes: "Initial" }),
    );

    expect(result.current.isHumanProtected("title")).toBe(false);
    expect(result.current.canApplyAiProposal("title", "Draft")).toBe(true);

    // HP-2: Human edits field
    act(() => {
      result.current.recordHumanEdit("title", "Edited by human");
    });
    expect(result.current.isHumanProtected("title")).toBe(true);
    expect(result.current.isHumanProtected("notes")).toBe(false);

    const filtered = result.current.filterAiPatch(
      { title: "AI title", notes: "AI notes" },
      { title: "Edited by human", notes: "Initial" },
    );
    expect(filtered.applied).toEqual({ notes: "AI notes" });
    expect(filtered.protectedKeys).toEqual(["title"]);

    // HP-4: Explicit consent bound to current value
    act(() => {
      result.current.setOverwriteConsent("title", true, "Edited by human");
    });
    expect(result.current.canApplyAiProposal("title", "Edited by human")).toBe(true);
    expect(result.current.canApplyAiProposal("title", "Further edited")).toBe(false);

    // HP-3: Editing back to baseline clears humanEdited flag while still withholding automatic overwrite
    act(() => {
      result.current.recordHumanEdit("title", "Draft");
    });
    expect(result.current.fields.title?.humanEdited).toBe(false);
    expect(result.current.fields.title?.allowAiOverwrite).toBe(false);
    expect(result.current.isHumanProtected("title")).toBe(false);

    // HP-5: Baseline reset re-enables clean consent
    act(() => {
      result.current.resetBaseline({ title: "Committed", notes: "Committed" });
    });
    expect(result.current.isHumanProtected("title")).toBe(false);
    expect(result.current.canApplyAiProposal("title", "Committed")).toBe(true);
  });
});
