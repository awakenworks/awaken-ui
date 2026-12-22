import { act, render, renderHook, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  AiAssistTrigger,
  AiPatchPreview,
  AiUndoStrip,
  UiLabelsProvider,
  buildPatchUndoSnapshot,
  computeInlineDiffSegments,
  resolveInitialPatchSelection,
  stripBoundedContextBlock,
  useAiPatchSession,
  type AiFieldPatch,
  type AiPatchProposal,
} from "../index.js";

type FormKey = "title" | "description" | "prompt";

const MULTI_PROPOSAL: AiPatchProposal<FormKey> = {
  id: "prop-1",
  rationale: "Tighten title and expand instructions",
  sourceLabel: "AI Proposal",
  patches: [
    {
      field: "title",
      label: "Title",
      before: "Daily bot",
      after: "Daily Triage Bot",
      reason: "Clarifies purpose",
    },
    {
      field: "description",
      label: "Description",
      before: "",
      after: "Summarizes overnight alerts.",
    },
    {
      field: "prompt",
      label: "System prompt",
      before: "Manual prompt",
      after: "Structured prompt",
      defaultSelected: false,
    },
  ],
};

describe("ai-patch-pure utilities", () => {
  it("resolves initial selection honoring defaultSelected, changes, and deduplication", () => {
    const patches: AiFieldPatch<FormKey>[] = [
      { field: "title", label: "Title", before: "a", after: "b" },
      { field: "description", label: "Desc", before: "same", after: "same" },
      { field: "prompt", label: "Prompt", before: "old", after: "new", defaultSelected: false },
      { field: "title", label: "Title dup", before: "x", after: "y" },
    ];
    expect(resolveInitialPatchSelection(patches)).toEqual(["title"]);

    const forced = resolveInitialPatchSelection([
      { field: "description", label: "Desc", before: "same", after: "same", defaultSelected: true },
    ]);
    expect(forced).toEqual(["description"]);
  });

  it("builds undo snapshot preferring live current values over patch.before", () => {
    const snapshot = buildPatchUndoSnapshot<FormKey>(
      { title: "Live title" },
      MULTI_PROPOSAL.patches.slice(0, 2),
    );
    expect(snapshot).toEqual({
      title: "Live title",
      description: "",
    });
  });

  it("computes word-aware inline diff segments including edge cases and large fallback", () => {
    expect(computeInlineDiffSegments("", "")).toEqual([]);
    expect(computeInlineDiffSegments("same", "same")).toEqual([{ kind: "equal", text: "same" }]);
    expect(computeInlineDiffSegments("", "added text")).toEqual([
      { kind: "added", text: "added text" },
    ]);
    expect(computeInlineDiffSegments("removed text", "")).toEqual([
      { kind: "removed", text: "removed text" },
    ]);
    expect(computeInlineDiffSegments("Daily triage bot", "Weekly triage assistant")).toEqual([
      { kind: "removed", text: "Daily" },
      { kind: "added", text: "Weekly" },
      { kind: "equal", text: " triage " },
      { kind: "removed", text: "bot" },
      { kind: "added", text: "assistant" },
    ]);

    const bigBefore = Array.from({ length: 260 }, (_, idx) => `a${idx}`).join(" ");
    const bigAfter = Array.from({ length: 260 }, (_, idx) => `b${idx}`).join(" ");
    const fallback = computeInlineDiffSegments(bigBefore, bigAfter);
    expect(fallback.some((seg) => seg.kind === "removed")).toBe(true);
    expect(fallback.some((seg) => seg.kind === "added")).toBe(true);
  });

  it("strips bounded context blocks cleanly while leaving unmatched text intact", () => {
    const wrapped = [
      "<!--CTX:START-->",
      "internal metadata",
      "<!--CTX:END-->",
      "",
      "User visible prompt",
      "<!--CTX:START-->extra<!--CTX:END-->",
    ].join("\n");
    expect(stripBoundedContextBlock(wrapped, "<!--CTX:START-->", "<!--CTX:END-->")).toBe(
      "User visible prompt",
    );
    expect(stripBoundedContextBlock("Plain message", "<!--CTX:START-->", "<!--CTX:END-->")).toBe(
      "Plain message",
    );
    expect(stripBoundedContextBlock("<!--CTX:START-->unclosed", "<!--CTX:START-->", "<!--CTX:END-->")).toBe(
      "<!--CTX:START-->unclosed",
    );
    expect(stripBoundedContextBlock("abc", "", "end")).toBe("abc");
  });
});

describe("useAiPatchSession headless hook", () => {
  it("manages selection, apply/undo snapshot, refinement count, and lifecycle statuses", () => {
    const onApply = vi.fn();
    const onUndo = vi.fn();
    const onRefine = vi.fn();
    const onDismiss = vi.fn();

    const { result, rerender } = renderHook(
      (props: {
        proposal?: AiPatchProposal<FormKey> | null;
        streaming?: boolean;
        error?: string | null;
      }) =>
        useAiPatchSession<FormKey>({
          proposal: props.proposal,
          streaming: props.streaming,
          error: props.error,
          getCurrentValues: () => ({ title: "Current title", description: "", prompt: "Manual prompt" }),
          onApply,
          onUndo,
          onRefine,
          onDismiss,
        }),
      { initialProps: { proposal: null as AiPatchProposal<FormKey> | null, streaming: false, error: null as string | null } },
    );

    expect(result.current.status).toBe("idle");

    rerender({ proposal: null, streaming: true, error: null });
    expect(result.current.status).toBe("streaming");

    rerender({ proposal: null, streaming: false, error: "Network timeout" });
    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe("Network timeout");

    rerender({ proposal: MULTI_PROPOSAL, streaming: false, error: null });
    expect(result.current.status).toBe("reviewing");
    expect(result.current.selectedFields).toEqual(["title", "description"]);
    expect(result.current.allSelected).toBe(false);

    act(() => result.current.toggleField("prompt"));
    expect(result.current.allSelected).toBe(true);

    act(() => result.current.clearAll());
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.applySelected()).toBeNull();

    act(() => result.current.selectAll());
    expect(result.current.selectedCount).toBe(3);

    act(() => {
      expect(result.current.submitRefinement("  ")).toBe(false);
      expect(result.current.submitRefinement("Make it shorter")).toBe(true);
    });
    expect(result.current.refinementCount).toBe(1);
    expect(onRefine).toHaveBeenCalledWith("Make it shorter");

    let applied: Readonly<Partial<Record<FormKey, string>>> | null = null;
    act(() => {
      applied = result.current.applySelected();
    });
    expect(applied).toEqual({
      title: "Daily Triage Bot",
      description: "Summarizes overnight alerts.",
      prompt: "Structured prompt",
    });
    expect(result.current.status).toBe("applied");
    expect(result.current.undoSnapshot?.appliedCount).toBe(3);
    expect(onApply).toHaveBeenCalledTimes(1);

    let restored: Readonly<Partial<Record<FormKey, string>>> | null = null;
    act(() => {
      restored = result.current.undoLastApply();
    });
    expect(restored).toEqual({
      title: "Current title",
      description: "",
      prompt: "Manual prompt",
    });
    expect(result.current.status).toBe("idle");
    expect(onUndo).toHaveBeenCalledTimes(1);

    rerender({
      proposal: { ...MULTI_PROPOSAL, id: "prop-2" },
      streaming: false,
      error: null,
    });
    expect(result.current.status).toBe("reviewing");
    expect(result.current.selectedFields).toEqual(["title", "description"]);

    act(() => result.current.dismiss());
    expect(result.current.status).toBe("idle");
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

describe("AiAssistTrigger, AiPatchPreview, and AiUndoStrip", () => {
  it("supports single-click Generate and populated Optimize menu with presets + custom instruction", async () => {
    const user = userEvent.setup();
    const onTrigger = vi.fn();

    const { rerender } = render(
      <AiAssistTrigger hasContent={false} onTrigger={onTrigger} />,
    );
    await user.click(screen.getByRole("button", { name: "Generate" }));
    expect(onTrigger).toHaveBeenCalledWith({});

    rerender(
      <AiAssistTrigger
        hasContent
        allowCustomInstruction
        presets={[
          { id: "concise", label: "Make concise", description: "Shorten copy", instruction: "Shorten" },
        ]}
        onTrigger={onTrigger}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Optimize" }));
    await user.click(screen.getByRole("button", { name: /Make concise/ }));
    expect(onTrigger).toHaveBeenLastCalledWith({ presetId: "concise", instruction: "Shorten" });

    await user.click(screen.getByRole("button", { name: "Optimize" }));
    await user.type(screen.getByPlaceholderText("Custom instruction..."), "Focus on SRE");
    await user.click(screen.getByRole("button", { name: "Run" }));
    expect(onTrigger).toHaveBeenLastCalledWith({ instruction: "Focus on SRE" });
  });

  it("switches automatically between compact single-field diff and checkable multi-field changeset", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const onApply = vi.fn();
    const onRefine = vi.fn();
    const onContinue = vi.fn();

    const singleProposal: AiPatchProposal<"title"> = {
      id: "single-1",
      rationale: "Improve clarity",
      patches: [{ field: "title", label: "Title", before: "Old bot", after: "New bot" }],
    };

    const { rerender, container } = render(
      <AiPatchPreview
        status="reviewing"
        proposal={singleProposal}
        onApply={onApply}
      />,
    );
    expect(container.querySelector("[data-mode='compact']")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apply" })).toBeInTheDocument();

    rerender(
      <AiPatchPreview
        status="reviewing"
        proposal={MULTI_PROPOSAL}
        selectedFields={["title", "description"]}
        onToggleField={onToggle}
        onSelectAll={vi.fn()}
        onClearAll={vi.fn()}
        onApply={onApply}
        onRetry={vi.fn()}
        onDismiss={vi.fn()}
        onRefine={onRefine}
        onContinueInCopilot={onContinue}
      />,
    );

    expect(container.querySelector("[data-mode='multi']")).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
    expect(screen.getByRole("button", { name: "Apply selected (2)" })).toBeEnabled();

    await user.click(screen.getByLabelText("System prompt"));
    expect(onToggle).toHaveBeenCalledWith("prompt");

    await user.type(screen.getByPlaceholderText("Refine this suggestion..."), "Use formal tone");
    await user.click(screen.getByRole("button", { name: "Refine" }));
    expect(onRefine).toHaveBeenCalledWith("Use formal tone");

    await user.click(screen.getByRole("button", { name: "Continue in Copilot" }));
    expect(onContinue).toHaveBeenCalledOnce();
  });

  it("renders AiUndoStrip and respects UiLabelsProvider overrides", async () => {
    const user = userEvent.setup();
    const onUndo = vi.fn();
    const onDismiss = vi.fn();

    render(
      <UiLabelsProvider
        labels={{
          aiAssist: {
            generate: "Draft with AI",
            undo: "Revert",
          },
        }}
      >
        <AiAssistTrigger hasContent={false} onTrigger={vi.fn()} />
        <AiUndoStrip appliedCount={2} onUndo={onUndo} onDismiss={onDismiss} />
      </UiLabelsProvider>,
    );

    expect(screen.getByRole("button", { name: "Draft with AI" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Applied 2 AI suggestions");
    await user.click(screen.getByRole("button", { name: "Revert" }));
    expect(onUndo).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});
