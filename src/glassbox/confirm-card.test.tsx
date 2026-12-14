import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  ConfirmCard,
  deriveConfirmCardState,
  filterEffectiveDiffRows,
  toneForConfirmState,
  type ConfirmCardState,
} from "../index.js";

/**
 * Cause/Effect Decision Table for ConfirmCard:
 * - CC-1: All 7 states map to deterministic status badge, tone, and recovery controls
 * - CC-2: confirming disables both Confirm & Cancel and sets loading on Confirm
 * - CC-3: dirtyAfterPreview disables Confirm and surfaces re-preview notice while keeping Cancel active
 * - CC-4: cancelled hides diff table and write buttons
 * - CC-5: applied renders receiptSummary and moves focus on settlement transition (unless disabled)
 * - CC-6: custom labels override all visible text without English fallback leaks
 * - CC-7: optional Provenance and Edit columns appear only when applicable
 */
describe("ConfirmCard + headless state projection", () => {
  it("CC-1: maps frozen command statuses and tones across all 7 states", () => {
    expect(deriveConfirmCardState({ commandStatus: "idle" })).toBe("preview");
    expect(deriveConfirmCardState({ commandStatus: "pending" })).toBe("confirming");
    expect(deriveConfirmCardState({ commandStatus: "succeeded" })).toBe("applied");
    expect(deriveConfirmCardState({ commandStatus: "unknown" })).toBe("unknown");
    expect(deriveConfirmCardState({ commandStatus: "refused", refusalKind: "stale" })).toBe("stale");
    expect(deriveConfirmCardState({ commandStatus: "refused", refusalKind: "forbidden" })).toBe("forbidden");
    expect(deriveConfirmCardState({ commandStatus: "refused", refusalKind: "other" })).toBe("preview");
    expect(deriveConfirmCardState({ commandStatus: "idle", cancelled: true })).toBe("cancelled");

    expect(toneForConfirmState("preview")).toBe("info");
    expect(toneForConfirmState("confirming")).toBe("info");
    expect(toneForConfirmState("applied")).toBe("success");
    expect(toneForConfirmState("stale")).toBe("warning");
    expect(toneForConfirmState("unknown")).toBe("warning");
    expect(toneForConfirmState("forbidden")).toBe("danger");
    expect(toneForConfirmState("cancelled")).toBe("neutral");
  });

  it("CC-7: filters noise diffs while preserving meaningful zero/false changes", () => {
    const filtered = filterEffectiveDiffRows([
      { key: "same", label: "Same", before: "a", after: "a" },
      { key: "zero", label: "Amount", before: "10", after: "0" },
      { key: "bool", label: "Enabled", before: "true", after: "false" },
      { key: "nullish", label: "Note", before: null, after: "Added" },
    ]);
    expect(filtered.map((r) => r.key)).toEqual(["zero", "bool", "nullish"]);
  });

  it("CC-1 & CC-7: renders diff, provenance, edit action, risk notice, and footer", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const onEdit = vi.fn();
    render(
      <ConfirmCard
        state="preview"
        headline="Publish policy"
        summary="Update public visibility."
        irreversible
        riskNotice="Double-check private records first."
        actorLabel="Alice"
        baselineRevision="v4"
        changes={[
          { key: "vis", label: "Visibility", before: "Private", after: "Public", source: "Scope policy", onEdit },
          { key: "noop", label: "Unchanged", before: "X", after: "X" },
        ]}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    expect(screen.getByRole("region", { name: "Publish policy" })).toBeInTheDocument();
    expect(screen.queryByText("Unchanged")).not.toBeInTheDocument();
    expect(screen.getByText("Scope policy")).toBeInTheDocument();
    expect(screen.getByText("Double-check private records first.")).toBeInTheDocument();
    expect(screen.getByText("Acting as Alice · Baseline v4 · Single-use")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit" }));
    expect(onEdit).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Confirm and apply" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("CC-2 & CC-3: enforces confirming and dirtyAfterPreview gates", () => {
    const { rerender } = render(
      <ConfirmCard
        state="preview"
        headline="Update"
        summary="Apply."
        dirtyAfterPreview
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Confirm and apply" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
    expect(screen.getByText("Re-preview required after editing.")).toBeInTheDocument();

    rerender(
      <ConfirmCard
        state="confirming"
        headline="Update"
        summary="Apply."
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Confirm and apply" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  });

  it("CC-4 & CC-5: hides diffs when cancelled and focuses region on settlement transition", () => {
    const { rerender } = render(
      <ConfirmCard
        state="confirming"
        headline="Commit change"
        summary="Commiting."
        changes={[{ key: "k", label: "Mode", before: "A", after: "B" }]}
      />,
    );

    rerender(
      <ConfirmCard
        state="applied"
        headline="Commit change"
        summary="Committed."
        receiptSummary="Saved as revision 5"
        changes={[{ key: "k", label: "Mode", before: "A", after: "B" }]}
      />,
    );
    const region = screen.getByRole("region", { name: "Commit change" });
    expect(document.activeElement).toBe(region);
    expect(screen.getByText("Saved as revision 5")).toBeInTheDocument();

    rerender(
      <ConfirmCard
        state="cancelled"
        headline="Commit change"
        summary="Cancelled."
        changes={[{ key: "k", label: "Mode", before: "A", after: "B" }]}
        onConfirm={vi.fn()}
      />,
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("CC-6: supports full localized label injection", () => {
    render(
      <ConfirmCard
        state="preview"
        headline="变更可见性"
        summary="将工作空间改为公开只读。"
        irreversible
        actorLabel="张三"
        baselineRevision="第 3 版"
        changes={[{ key: "v", label: "可见性", before: "私有", after: "公开" }]}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        labels={{
          states: { preview: "预览" },
          irreversibleBadge: "确认后不可撤回",
          fieldColumn: "字段",
          beforeColumn: "原来",
          afterColumn: "改为",
          confirmAction: "确认并生效",
          cancelAction: "取消",
          formatFooter: (actor, rev) => `以 ${actor} 身份 · 基线 ${rev} · 只生效一次`,
        }}
      />,
    );

    expect(screen.getByText("预览")).toBeInTheDocument();
    expect(screen.getByText("确认后不可撤回")).toBeInTheDocument();
    expect(screen.getByText("以 张三 身份 · 基线 第 3 版 · 只生效一次")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "确认并生效" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "取消" })).toBeInTheDocument();
  });

  it.each([
    ["stale", "Refresh latest state"],
    ["unknown", "Retry original request"],
    ["forbidden", "Copy link for authorized operator"],
  ] as const)("CC-1: renders dedicated recovery control for %s", (state: ConfirmCardState, label: string) => {
    render(
      <ConfirmCard
        state={state}
        headline="Apply update"
        summary="Confirm update."
        onRefresh={vi.fn()}
        onRetryOriginal={vi.fn()}
        handoffUrl="https://example.invalid/item/1"
      />,
    );
    expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
  });

  it("CC-8: respects autoFocusOnSettlement=false, focuses on stale/unknown/forbidden, and omits empty table", () => {
    const { rerender } = render(
      <ConfirmCard
        state="preview"
        headline="Quiet card"
        summary="No diff rows."
        changes={[]}
        autoFocusOnSettlement={false}
      />,
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    rerender(
      <ConfirmCard
        state="stale"
        headline="Quiet card"
        summary="Stale."
        changes={[]}
        autoFocusOnSettlement={false}
      />,
    );
    expect(document.activeElement).not.toBe(screen.getByRole("region", { name: "Quiet card" }));

    rerender(
      <ConfirmCard
        state="forbidden"
        headline="Quiet card"
        summary="Forbidden."
        changes={[{ key: "k", label: "Role", before: undefined, after: "Admin" }]}
        autoFocusOnSettlement
      />,
    );
    expect(document.activeElement).toBe(screen.getByRole("region", { name: "Quiet card" }));
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});
