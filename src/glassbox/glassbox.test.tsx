import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GlassBoxDependencyChain,
  GlassBoxPipelineRail,
  GlassBoxProposalCard,
  InlineConfirmButton,
  TermHelp,
} from "../index.js";

describe("Glass-Box shared primitives", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("InlineConfirmButton arms on first click, confirms on second, and auto-disarms on timeout or Escape", () => {
    vi.useFakeTimers();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <InlineConfirmButton
        label="Demote zone"
        confirmLabel="Confirm demote"
        timeoutMs={3500}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    const btn = screen.getByRole("button", { name: "Demote zone" });
    expect(btn).toHaveAttribute("data-armed", "false");

    // 1st click arms without firing onConfirm
    fireEvent.click(btn);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(btn).toHaveAttribute("data-armed", "true");
    expect(btn).toHaveTextContent("Confirm demote");

    // Timeout auto-disarms
    act(() => {
      vi.advanceTimersByTime(3600);
    });
    expect(btn).toHaveAttribute("data-armed", "false");
    expect(onCancel).toHaveBeenCalledTimes(1);

    // Arm again -> Escape disarms
    fireEvent.click(btn);
    fireEvent.keyDown(btn, { key: "Escape" });
    expect(btn).toHaveAttribute("data-armed", "false");
    expect(onConfirm).not.toHaveBeenCalled();

    // Arm + confirm click fires onConfirm once
    fireEvent.click(btn);
    fireEvent.click(btn);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(btn).toHaveAttribute("data-armed", "false");
  });

  it("TermHelp toggles an accessible 3-part glossary popover and closes on Escape", () => {
    render(
      <TermHelp
        purpose="Blocks unsafe actuation until verified."
        benefit="Prevents unintended physical emissions."
        term="Fail-Closed Admission Gate"
      />
    );

    const trigger = screen.getByRole("button", { name: /Fail-Closed Admission Gate/ });
    expect(screen.queryByRole("tooltip")).toBeNull();

    fireEvent.click(trigger);
    const tip = screen.getByRole("tooltip");
    expect(tip).toHaveTextContent("Blocks unsafe actuation until verified.");
    expect(tip).toHaveTextContent("Prevents unintended physical emissions.");
    expect(tip).toHaveTextContent("Fail-Closed Admission Gate");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("GlassBoxPipelineRail renders compact 1-line strip by default and expands provenance grid on click", () => {
    render(
      <GlassBoxPipelineRail
        stages={[
          { id: "s1", title: "Sniff", engineLabel: "Deterministic", state: "done", metric: "2 frames", detail: "Archived SHA-256" },
          { id: "s2", title: "Guard", engineLabel: "Rule Engine", state: "warn", metric: "1 alert", detail: "100x scale mismatch" },
        ]}
      />
    );

    expect(screen.getByText("Pipeline 1/2")).toBeInTheDocument();
    expect(screen.queryByText("Archived SHA-256")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getByText("Archived SHA-256")).toBeInTheDocument();
    expect(screen.getByText("100x scale mismatch")).toBeInTheDocument();
  });

  it("GlassBoxProposalCard auto-expands on exception/pending and compresses settled green proposals into 1 line", () => {
    const onSelectBranch = vi.fn();

    const { rerender } = render(
      <GlassBoxProposalCard
        status="pending"
        isException
        sourceLabel="Rule Engine"
        statusLabel="Needs Review"
        headline="Battery scale anomaly detected"
        receiptSummary="Resolved with x100 scale"
        branches={[
          { branchKey: "SCALE_100X", title: "Apply x100", impact: "Fixes low-battery false alarm", recommended: true, tone: "warning" },
          { branchKey: "MANUAL", title: "Edit manually", impact: "Keep raw mapping" },
        ]}
        onSelectBranch={onSelectBranch}
        details={<div>Full technical audit</div>}
      />
    );

    // Pending/exception auto-expands branch cards
    expect(screen.getByText("Apply x100")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Apply" })[0]!);
    expect(onSelectBranch).toHaveBeenCalledWith("SCALE_100X");

    // Settled green state collapses into 1-line receipt strip
    rerender(
      <GlassBoxProposalCard
        key="settled"
        status="approved"
        sourceLabel="AI Strategy"
        statusLabel="Approved"
        headline="Disposal plan dispatched"
        receiptSummary="Ticket auth-01 · SHA-256 abc123"
        details={<div>Full technical audit</div>}
      />
    );
    expect(screen.getByText("Ticket auth-01 · SHA-256 abc123")).toBeInTheDocument();
    expect(screen.queryByText("Full technical audit")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getByText("Full technical audit")).toBeInTheDocument();
  });

  it("GlassBoxDependencyChain renders 1-line path and auto-expands when autoExpandOnIssue sees a blocked node", () => {
    render(
      <GlassBoxDependencyChain
        autoExpandOnIssue
        nodes={[
          { id: "n1", label: "Source", value: "sniffer-01", state: "done" },
          { id: "n2", label: "Admission Gate", value: "409 Blocked", detail: "Run 4-step verification", state: "blocked" },
        ]}
      />
    );

    expect(screen.getByText("Run 4-step verification")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hide chain" }));
    expect(screen.queryByText("Run 4-step verification")).toBeNull();
  });
});
