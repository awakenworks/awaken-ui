import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as root from "../src/index.js";
import * as core from "../src/core/index.js";
import * as pure from "../src/pure/index.js";
import * as headless from "../src/headless/index.js";
import * as ai from "../src/ai/index.js";
import * as glassbox from "../src/glassbox/index.js";
import * as workbench from "../src/workbench/index.js";
import * as suite from "../src/suite/index.js";

/**
 * Layer Contract Tests:
 * - LC-1: Every L3/L4 subpath exports its documented surface and matches root re-exports (zero breaking drift)
 * - LC-2: L1 headless exports pure hooks/functions only (no visual components)
 * - LC-3: L4 suite-domain patterns are isolated under `@awaken/ui/suite` and never leak into `@awaken/ui/ai`, `@awaken/ui/glassbox`, or `@awaken/ui/workbench`
 */
describe("L0-L4 layered subpath exports", () => {
  it("LC-1: exports consistent symbols across subpath entrypoints and root re-exports", () => {
    expect(ai.CopilotDock).toBe(root.CopilotDock);
    expect(ai.VerifiedCitationBar).toBe(root.VerifiedCitationBar);
    expect(ai.ChatComposer).toBe(root.ChatComposer);
    expect(ai.ToolCallCard).toBe(root.ToolCallCard);
    expect(ai.AiAssistTrigger).toBe(root.AiAssistTrigger);
    expect(ai.AiPatchPreview).toBe(root.AiPatchPreview);
    expect(ai.AiUndoStrip).toBe(root.AiUndoStrip);
    expect(ai.InlineObjectCard).toBe(root.InlineObjectCard);
    expect(ai.AttachmentTray).toBe(root.AttachmentTray);
    expect(ai.VoiceInputControl).toBe(root.VoiceInputControl);
    expect(ai.MessageAttachments).toBe(root.MessageAttachments);

    expect(glassbox.ConfirmCard).toBe(root.ConfirmCard);
    expect(glassbox.InlineConfirmButton).toBe(root.InlineConfirmButton);
    expect(glassbox.TermHelp).toBe(root.TermHelp);
    expect(glassbox.TruthfulMetric).toBe(root.TruthfulMetric);
    expect(glassbox.LiveActivityGlyph).toBe(root.LiveActivityGlyph);

    expect(workbench.DesignWorkbench).toBe(root.DesignWorkbench);
    expect(workbench.ContextPanel).toBe(root.ContextPanel);
    expect(workbench.ContextReturnBar).toBe(root.ContextReturnBar);
    expect(workbench.KeepAliveTabs).toBe(root.KeepAliveTabs);
    expect(workbench.AdaptiveDetailPanel).toBe(root.AdaptiveDetailPanel);
    expect(workbench.EventReplayScrubber).toBe(root.EventReplayScrubber);
    expect(workbench.StructuredDiff).toBe(root.StructuredDiff);
    expect(workbench.ArtifactCanvasDock).toBe(root.ArtifactCanvasDock);

    expect(suite.DelegationStamp).toBe(root.DelegationStamp);
    expect(suite.PersonalRuleCard).toBe(root.PersonalRuleCard);
    expect(suite.SuiteSwitcher).toBe(root.SuiteSwitcher);
  });

  it("LC-2: keeps L1 headless strictly free of visual component exports", () => {
    expect(typeof headless.useFrozenCommand).toBe("function");
    expect(typeof headless.useHumanFieldProtection).toBe("function");
    expect(typeof headless.diffStructuredObjects).toBe("function");
    expect(typeof headless.orderContextRows).toBe("function");
    expect(typeof headless.summarizeContextPanel).toBe("function");
    expect(typeof headless.computeDeadlineStatus).toBe("function");
    expect(typeof headless.useDirtyOverlayGuard).toBe("function");
    expect(typeof headless.useAiPatchSession).toBe("function");
    expect(typeof headless.useVoiceRecorder).toBe("function");
    expect(typeof headless.useCopilotConversations).toBe("function");
    expect("ConfirmCard" in headless).toBe(false);
    expect("AiPatchPreview" in headless).toBe(false);
    expect("InlineObjectCard" in headless).toBe(false);
    expect("ArtifactCanvasDock" in headless).toBe(false);
    expect("CopilotDock" in headless).toBe(false);
    expect("DelegationStamp" in headless).toBe(false);
    expect("FormDrawer" in headless).toBe(false);
    expect("ProblemNotice" in headless).toBe(false);
    expect("DeadlineMeter" in headless).toBe(false);
  });

  it("LC-3: keeps L4 suite-domain patterns isolated from L3 neutral pattern entrypoints", () => {
    for (const suiteSymbol of ["DelegationStamp", "PersonalRuleCard", "SuiteSwitcher"]) {
      expect(suiteSymbol in ai).toBe(false);
      expect(suiteSymbol in glassbox).toBe(false);
      expect(suiteSymbol in workbench).toBe(false);
    }
  });

  it("LC-4: exposes strictly business-agnostic L2 primitives from @awaken/ui/core", () => {
    expect(core.Button).toBe(root.Button);
    expect(core.UiLabelsProvider).toBe(root.UiLabelsProvider);
    expect(core.useUiLabels).toBe(root.useUiLabels);
    expect(core.Combobox).toBe(root.Combobox);
    expect(core.defaultFilterComboboxOption).toBe(root.defaultFilterComboboxOption);
    expect(core.Dialog).toBe(root.Dialog);
    expect(core.Drawer).toBe(root.Drawer);
    expect(core.FormDrawer).toBe(root.FormDrawer);
    expect(core.CommandPalette).toBe(root.CommandPalette);
    expect(core.Tooltip).toBe(root.Tooltip);
    expect(core.TooltipProvider).toBe(root.TooltipProvider);
    expect(core.DataGrid).toBe(root.DataGrid);
    expect(core.ToastProvider).toBe(root.ToastProvider);
    expect(core.ProblemNotice).toBe(root.ProblemNotice);
    expect(core.DeadlineMeter).toBe(root.DeadlineMeter);
    expect(core.IdentityCard).toBe(root.IdentityCard);
    expect(core.Tabs).toBe(root.Tabs);

    for (const nonCoreSymbol of [
      "ChatComposer",
      "CopilotDock",
      "VerifiedCitationBar",
      "ConfirmCard",
      "InlineConfirmButton",
      "GlassBoxPipelineRail",
      "DesignWorkbench",
      "ContextPanel",
      "AdaptiveDetailPanel",
      "StructuredDiff",
      "EventReplayScrubber",
      "SuiteSwitcher",
      "DelegationStamp",
      "PersonalRuleCard",
    ]) {
      expect(nonCoreSymbol in core, `@awaken/ui/core must not export ${nonCoreSymbol}`).toBe(false);
    }
  });

  it("LC-5: keeps @awaken/ui/pure strictly framework-agnostic with zero React hooks or visual components", () => {
    expect(pure.saveSessionDraft).toBe(root.saveSessionDraft);
    expect(pure.redactSensitive).toBe(root.redactSensitive);
    expect(pure.diffStructuredObjects).toBe(root.diffStructuredObjects);
    expect(pure.computeDeadlineStatus).toBe(root.computeDeadlineStatus);
    expect(pure.orderContextRows).toBe(root.orderContextRows);
    expect(pure.verifyCitationsInText).toBe(root.verifyCitationsInText);
    expect(pure.canOverwriteField).toBe(root.canOverwriteField);
    expect(pure.deriveConfirmCardState).toBe(root.deriveConfirmCardState);
    expect(pure.selectVisibleTasks).toBe(root.selectVisibleTasks);
    expect(pure.resolveInitialPatchSelection).toBe(root.resolveInitialPatchSelection);
    expect(pure.buildPatchUndoSnapshot).toBe(root.buildPatchUndoSnapshot);
    expect(pure.computeInlineDiffSegments).toBe(root.computeInlineDiffSegments);
    expect(pure.stripBoundedContextBlock).toBe(root.stripBoundedContextBlock);

    for (const reactOrUiSymbol of [
      "Button",
      "Dialog",
      "ConfirmCard",
      "useConfirmCard",
      "useVerifiedCitations",
      "useHumanFieldProtection",
      "useTaskTrayController",
      "useDirtyOverlayGuard",
      "useCommandPalette",
    ]) {
      expect(reactOrUiSymbol in pure, `@awaken/ui/pure must not export ${reactOrUiSymbol}`).toBe(false);
    }
  });

  it("LC-6: keeps L2 UiLabels free of L3 AI/Workbench label group definitions", () => {
    const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
    const coreLabelsSource = readFileSync(resolve(pkgRoot, "src/core/primitives/ui-labels.tsx"), "utf8");
    for (const l3Group of ["aiAssist", "inlineObject", "artifactCanvas", "copilotDock", "attachments"]) {
      expect(coreLabelsSource).not.toContain(l3Group);
    }
    const distCoreLabelsDts = resolve(pkgRoot, "dist/core/primitives/ui-labels.d.ts");
    if (existsSync(distCoreLabelsDts)) {
      const dts = readFileSync(distCoreLabelsDts, "utf8");
      for (const l3Group of ["aiAssist", "inlineObject", "artifactCanvas", "copilotDock", "attachments"]) {
        expect(dts).not.toContain(l3Group);
      }
    }
  });
});
