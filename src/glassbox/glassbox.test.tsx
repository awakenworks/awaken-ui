import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DelegationStamp,
  GlassBoxDependencyChain,
  GlassBoxPipelineRail,
  GlassBoxProposalCard,
  InlineConfirmButton,
  PersonalRuleCard,
  TermHelp,
} from "../index.js";

describe("Glass-Box shared primitives", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("InlineConfirmButton arms on first click, disarms on timeout or Escape, and guards async re-entry", async () => {
    vi.useFakeTimers();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const ref = createRef<HTMLButtonElement>();

    render(
      <InlineConfirmButton
        ref={ref}
        label="Demote zone"
        confirmLabel="Confirm demote"
        timeoutMs={3500}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    const btn = screen.getByRole("button", { name: "Demote zone" });
    expect(ref.current).toBe(btn);
    expect(btn).toHaveAttribute("data-armed", "false");

    fireEvent.click(btn);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(btn).toHaveAttribute("data-armed", "true");
    expect(btn).toHaveTextContent("Confirm demote");
    expect(screen.getByRole("status")).toHaveTextContent("Confirm demote");

    act(() => {
      vi.advanceTimersByTime(3600);
    });
    expect(btn).toHaveAttribute("data-armed", "false");
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(btn);
    fireEvent.keyDown(btn, { key: "Escape" });
    expect(btn).toHaveAttribute("data-armed", "false");
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(2);

    vi.useRealTimers();

    // Async confirmation locks button while pending and clears after settlement
    let resolveConfirm: (() => void) | undefined;
    const asyncConfirm = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveConfirm = resolve;
        }),
    );

    const user = userEvent.setup();
    render(
      <InlineConfirmButton
        label="Revoke token"
        confirmLabel="Confirm revoke"
        onConfirm={asyncConfirm}
      />,
    );

    const asyncBtn = screen.getByRole("button", { name: "Revoke token" });
    await user.click(asyncBtn);
    await user.click(asyncBtn);
    expect(asyncConfirm).toHaveBeenCalledTimes(1);
    expect(asyncBtn).toBeDisabled();
    expect(asyncBtn).toHaveAttribute("aria-busy", "true");

    // Duplicate click while in flight is ignored
    await user.click(asyncBtn);
    expect(asyncConfirm).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveConfirm?.();
    });
    await waitFor(() => expect(asyncBtn).not.toBeDisabled());
    expect(asyncBtn).toHaveAttribute("data-armed", "false");
  });

  it("TermHelp uses headless portal popover, isolates parent clicks, and closes on Escape", async () => {
    const user = userEvent.setup();
    const parentClick = vi.fn();
    const triggerRef = createRef<HTMLButtonElement>();

    render(
      <div onClick={parentClick}>
        <TermHelp
          ref={triggerRef}
          purpose="Blocks unsafe actuation until verified."
          benefit="Prevents unintended physical emissions."
          term="Fail-Closed Admission Gate"
        />
      </div>,
    );

    const trigger = screen.getByRole("button", { name: /Fail-Closed Admission Gate/ });
    expect(triggerRef.current).toBe(trigger);
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.click(trigger);
    expect(parentClick).not.toHaveBeenCalled();

    const dialog = screen.getByRole("dialog", { name: /Fail-Closed Admission Gate/ });
    expect(dialog).toHaveTextContent("Blocks unsafe actuation until verified.");
    expect(dialog).toHaveTextContent("Prevents unintended physical emissions.");
    expect(dialog).toHaveTextContent("Fail-Closed Admission Gate");
    // Rendered via portal outside the parent wrapper
    expect(trigger.parentElement?.contains(dialog)).toBe(false);

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("GlassBoxPipelineRail renders compact 1-line strip with non-color state labels and expands with aria-controls", async () => {
    const user = userEvent.setup();
    render(
      <GlassBoxPipelineRail
        labels={{
          formatSummary: (done, total) => `阶段 ${done}/${total}`,
          formatEngine: (engine) => <>执行引擎：{engine}</>,
        }}
        stages={[
          {
            id: "s1",
            title: "Sniff",
            engineLabel: "Deterministic",
            state: "done",
            metric: "2 frames",
            detail: "Archived SHA-256",
          },
          {
            id: "s2",
            title: "Guard",
            engineLabel: "Rule Engine",
            state: "warn",
            metric: "1 alert",
            detail: "100x scale mismatch",
          },
        ]}
      />,
    );

    expect(screen.getByText("阶段 1/2")).toBeInTheDocument();
    expect(screen.queryByText("Archived SHA-256")).toBeNull();

    const toggle = screen.getByRole("button", { name: "Details" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    const controlsId = toggle.getAttribute("aria-controls");
    expect(controlsId).toBeTruthy();

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(controlsId!)).toBeInTheDocument();
    expect(screen.getByText("Archived SHA-256")).toBeInTheDocument();
    expect(screen.getByText("100x scale mismatch")).toBeInTheDocument();
    expect(screen.getByText("执行引擎：Deterministic")).toBeInTheDocument();
    expect(screen.getByText("执行引擎：Rule Engine")).toBeInTheDocument();
  });

  it("GlassBoxProposalCard auto-expands on exception/pending and re-collapses on settlement without requiring a key reset", async () => {
    const user = userEvent.setup();
    const onSelectBranch = vi.fn();

    const { rerender } = render(
      <GlassBoxProposalCard
        status="pending"
        isException
        sourceLabel="Rule Engine"
        statusLabel="Needs Review"
        confidence="92%"
        headline="Battery scale anomaly detected"
        alerts={["100x telemetry drift"]}
        branches={[
          {
            branchKey: "SCALE_100X",
            title: "Apply x100",
            impact: "Fixes low-battery false alarm",
            recommended: true,
            tone: "warning",
          },
          {
            branchKey: "MANUAL",
            title: "Edit manually",
            impact: "Keep raw mapping",
          },
        ]}
        onSelectBranch={onSelectBranch}
        details={<div>Full technical audit</div>}
      />,
    );

    expect(screen.getByText("92%")).toBeInTheDocument();
    expect(screen.getByText("100x telemetry drift")).toBeInTheDocument();
    expect(screen.getByText("Apply x100")).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "Apply" })[0]!);
    expect(onSelectBranch).toHaveBeenCalledWith("SCALE_100X");

    // User manually collapses then re-expands while still pending
    await user.click(screen.getByRole("button", { name: "Collapse" }));
    expect(screen.queryByText("Apply x100")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getByText("Apply x100")).toBeInTheDocument();

    // Settling to approved WITHOUT changing key automatically collapses into receipt strip
    rerender(
      <GlassBoxProposalCard
        status="approved"
        sourceLabel="AI Strategy"
        statusLabel="Approved"
        headline="Disposal plan dispatched"
        receiptSummary="Ticket auth-01 · SHA-256 abc123"
        details={<div>Full technical audit</div>}
      />,
    );
    expect(screen.getByText("Ticket auth-01 · SHA-256 abc123")).toBeInTheDocument();
    expect(screen.queryByText("Full technical audit")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getByText("Full technical audit")).toBeInTheDocument();
  });

  it("GlassBoxDependencyChain renders remediation/checks and auto-expands when a node transitions to blocked", async () => {
    const user = userEvent.setup();
    const onRemediate = vi.fn();

    const { rerender } = render(
      <GlassBoxDependencyChain
        autoExpandOnIssue
        nodes={[
          { id: "n1", label: "Source", value: "sniffer-01", state: "done" },
          { id: "n2", label: "Admission Gate", value: "Ready", detail: "All checks passed", state: "done" },
        ]}
      />,
    );

    // Green state stays collapsed
    expect(screen.queryByText("All checks passed")).toBeNull();

    // Transitioning to blocked auto-expands without key change
    rerender(
      <GlassBoxDependencyChain
        autoExpandOnIssue
        remediation={
          <button type="button" onClick={onRemediate}>
            Fix prerequisite
          </button>
        }
        checks={<span>Deterministic guardrails: 1 blocked</span>}
        nodes={[
          { id: "n1", label: "Source", value: "sniffer-01", state: "done" },
          {
            id: "n2",
            label: "Admission Gate",
            value: "409 Blocked",
            detail: "Run 4-step verification",
            state: "blocked",
          },
        ]}
      />,
    );

    expect(screen.getByText("Run 4-step verification")).toBeInTheDocument();
    expect(screen.getByText("Deterministic guardrails: 1 blocked")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Fix prerequisite" }));
    expect(onRemediate).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Hide chain" }));
    expect(screen.queryByText("Run 4-step verification")).toBeNull();
  });

  it("DelegationStamp preserves accountable human identity and exposes owner take-over/pause controls", async () => {
    const user = userEvent.setup();
    const onPause = vi.fn();
    const onTakeOver = vi.fn();

    const { rerender } = render(
      <DelegationStamp
        accountableName="张伟"
        state="delegated_running"
        executorName="双引擎开发审查流"
        stepProgress="2/4 步"
        ruleVersionLabel="规则 v2"
        canControl
        onPause={onPause}
        onTakeOver={onTakeOver}
      />,
    );

    expect(screen.getByText("张伟")).toBeInTheDocument();
    expect(screen.getByText(/按授权执行中.*双引擎开发审查流.*2\/4 步/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "暂停" }));
    await user.click(screen.getByRole("button", { name: "我亲自接管" }));
    expect(onPause).toHaveBeenCalledTimes(1);
    expect(onTakeOver).toHaveBeenCalledTimes(1);

    rerender(
      <DelegationStamp
        accountableName="陈明"
        state="virtual_workstation"
        executorName="E2E 视觉验收工位"
      />,
    );
    expect(screen.getByText("主管：陈明")).toBeInTheDocument();
    expect(screen.getByText(/虚拟工位执行.*E2E 视觉验收工位/)).toBeInTheDocument();

    rerender(
      <DelegationStamp
        accountableName="陈明"
        state="mandatory_personal_only"
      />,
    );
    expect(screen.getByText(/必须本人审阅/)).toBeInTheDocument();
  });

  it("PersonalRuleCard renders checkpoints, fork lineage, and arms two-step revoke", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const onSimulate = vi.fn();
    const onFork = vi.fn();
    const onRevoke = vi.fn();

    render(
      <PersonalRuleCard
        title="低风险单测自动快修"
        priority={1}
        active
        mode="handle"
        triggerSummary="任务分派给我"
        conditionSummary="标签含 unit-test 且低风险"
        executorLabel="单引擎快修子流程"
        checkpoints={["方案确认", "看 Diff 后提 MR"]}
        timeoutLabel="2 小时未处理自动接管"
        forkedFrom="李四 · v3"
        personalOnlyNotice="高危生产审批节点不可自动放行"
        onToggle={onToggle}
        onSimulate={onSimulate}
        onFork={onFork}
        onRevoke={onRevoke}
      />,
    );

    expect(screen.getByText("低风险单测自动快修")).toBeInTheDocument();
    expect(screen.getByText("Fork 自 李四 · v3")).toBeInTheDocument();
    expect(screen.getByText("⏸ 方案确认")).toBeInTheDocument();
    expect(screen.getByText(/高危生产审批节点不可自动放行/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "试算命中" }));
    await user.click(screen.getByRole("button", { name: "Fork 副本" }));
    await user.click(screen.getByRole("button", { name: "暂停" }));
    expect(onSimulate).toHaveBeenCalledTimes(1);
    expect(onFork).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledWith(false);

    // Revoke requires two clicks (InlineConfirmButton)
    await user.click(screen.getByRole("button", { name: "撤销规则" }));
    expect(onRevoke).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "确认撤销" }));
    expect(onRevoke).toHaveBeenCalledTimes(1);
  });
});
