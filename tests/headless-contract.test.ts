import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as headless from "../src/headless/index.js";

const currentDir = dirname(fileURLToPath(import.meta.url));

/**
 * Contract test for `@awaken/ui/headless`:
 * - HC-1: Exports all pure headless hooks and state machines
 * - HC-2: Contains zero CSS imports, zero styled component references, and zero router/query imports
 */
describe("@awaken/ui/headless purity contract", () => {
  it("HC-1: exports the complete headless API surface", () => {
    const expectedFunctions = [
      "useFrozenCommand",
      "canOverwriteField",
      "filterProtectedAiPatch",
      "useHumanFieldProtection",
      "deriveConfirmCardState",
      "filterEffectiveDiffRows",
      "toneForConfirmState",
      "useConfirmCard",
      "collectCitationTokens",
      "sanitizeCitationHref",
      "verifyCitationsInText",
      "useVerifiedCitations",
      "useMediaQuery",
      "useAdaptiveDetailPanel",
      "useCopilotDock",
      "useDraftHandoff",
      "selectVisibleTasks",
      "useTaskTrayController",
      "useCommandPalette",
      "useCommandPaletteShortcut",
      "useUnsavedChangesGuard",
      "useChatDraft",
      "isSensitiveKey",
      "redactSensitive",
      "useSearchField",
      "useQueueKeys",
      "saveSessionDraft",
      "peekSessionDraft",
      "takeSessionDraft",
      "clearSessionDraft",
      "useReplayTimeline",
      "diffStructuredObjects",
      "orderContextRows",
    ] as const;

    for (const name of expectedFunctions) {
      expect(typeof (headless as Record<string, unknown>)[name], name).toBe("function");
    }
    expect(headless.DEFAULT_TASK_TRAY_TIMINGS).toEqual({
      revealDelayMs: 2_000,
      reassuranceDelayMs: 10_000,
      autoDismissMs: 6_000,
    });
  });

  it("HC-2: stays strictly decoupled from CSS, JSX styled components, and product routers", () => {
    const source = readFileSync(resolve(currentDir, "../src/headless/index.ts"), "utf8");
    expect(source).not.toMatch(/\.css["']/);
    expect(source).not.toMatch(/\bConfirmCard\b/);
    expect(source).not.toMatch(/\bVerifiedCitationBar\b/);
    expect(source).not.toMatch(/\bAdaptiveDetailPanel\b/);
    expect(source).not.toMatch(/\bCopilotDock\b/);
    expect(source).not.toMatch(/\bTaskTrayProvider\b/);
    expect(source).not.toMatch(/react-router|@tanstack|@base-ui/);
  });
});
