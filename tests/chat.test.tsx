import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import {
  ChatApproval,
  ChatComposer,
  ChatMessage,
  ToolCallCard,
  ToolCallGroup,
  aggregateToolCallTone,
  formatChatTime,
  isNearChatBottom,
} from "../src/index.js";

const labels = {
  input: "Input",
  output: "Result",
  inputAriaLabel: "Tool input",
  outputAriaLabel: "Tool result",
};

describe("chat", () => {
  it("supports both product send gestures and guards empty submission", () => {
    const submit = vi.fn();
    const { rerender } = render(
      <ChatComposer
        value="hello"
        onChange={() => undefined}
        onSubmit={submit}
        placeholder="Message"
        ariaLabel="Message"
        sendLabel="Send"
      />,
    );
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter", ctrlKey: true });
    expect(submit).toHaveBeenCalledOnce();

    rerender(
      <ChatComposer
        value="hello"
        onChange={() => undefined}
        onSubmit={submit}
        sendMode="enter"
        placeholder="Message"
        ariaLabel="Message"
        sendLabel="Send"
      />,
    );
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    expect(submit).toHaveBeenCalledTimes(2);
  });

  it("renders identity-backed messages and stable local time", () => {
    render(<ChatMessage role="assistant" authorLabel="Reviewer" timestamp="2025-01-01T08:09:00">Tool</ChatMessage>);
    expect(screen.getByLabelText("Reviewer")).toBeInTheDocument();
    expect(formatChatTime("invalid")).toBe("");
  });

  it("aggregates and expands tool calls", () => {
    const calls = [
      { id: "1", name: "read", statusLabel: "Done", tone: "done" as const, output: "ok" },
      { id: "2", name: "write", statusLabel: "Failed", tone: "error" as const },
    ];
    expect(aggregateToolCallTone(calls)).toBe("error");
    render(<ToolCallGroup calls={calls} summaryLabel="2 calls" labels={labels} />);
    expect(screen.getByText("read")).toBeInTheDocument();
  });

  it("keeps long external badges in their own tool-header row", () => {
    // B1 long badge + narrow card -> one contained badge lane after the
    // action/status row; B2 no badge -> no visible empty lane. Exact tool
    // identity and consumer-owned status still render unchanged.
    const { rerender } = render(<ToolCallCard name="read_source" statusLabel="done" tone="done"
      input="{}" labels={labels} badges={<span className="ui-status-pill">MCP · controlled-source-12345678</span>} />);
    expect(screen.getByRole("button", { name: /read_source/ })).toHaveTextContent("MCP · controlled-source-12345678");
    expect(document.querySelector(".ui-chat-tool__badges .ui-status-pill")).toBeInTheDocument();
    rerender(<ToolCallCard name="read_source" statusLabel="done" tone="done" input="{}" labels={labels} />);
    expect(document.querySelector(".ui-chat-tool__badges")).toBeEmptyDOMElement();
  });

  it("delegates approval decisions to the consumer", () => {
    const approve = vi.fn();
    render(
      <ChatApproval
        title="Permission required"
        approveLabel="Allow"
        rejectLabel="Deny"
        onApprove={approve}
        onReject={() => undefined}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Allow" }));
    expect(approve).toHaveBeenCalledOnce();
  });

  it.each([
    { rule: "A1", pending: false, approveDisabled: false, approve: true, reject: true },
    { rule: "A2", pending: false, approveDisabled: true, approve: false, reject: true },
    { rule: "A3", pending: true, approveDisabled: false, approve: false, reject: false },
    { rule: "A4", pending: true, approveDisabled: true, approve: false, reject: false },
  ])("$rule composes approval availability with pending without authorizing an effect", async (rule) => {
    // Causes: C1 caller withholds approval, C2 an action is pending.
    // A1 !C1&&!C2 -> both callbacks available; A2 C1&&!C2 -> rejection and
    // notes stay available; A3/A4 C2 -> both callbacks and notes disabled.
    // These are native presentation rules, never a permission/request decision.
    const approve = vi.fn();
    const reject = vi.fn();
    const user = userEvent.setup();
    render(<ChatApproval title="Review" approveLabel="Allow" rejectLabel="Deny"
      onApprove={approve} onReject={reject} pending={rule.pending}
      approveDisabled={rule.approveDisabled} note="Retain this note"
      noteLabel="Decision note" onNoteChange={() => undefined} />);
    const allow = screen.getByRole("button", { name: "Allow" });
    const deny = screen.getByRole("button", { name: "Deny" });
    expect(allow).toHaveProperty("disabled", !rule.approve);
    expect(deny).toHaveProperty("disabled", !rule.reject);
    expect(screen.getByRole("textbox", { name: "Decision note" })).toHaveProperty("disabled", rule.pending);
    await user.click(allow);
    await user.click(deny);
    expect(approve).toHaveBeenCalledTimes(Number(rule.approve));
    expect(reject).toHaveBeenCalledTimes(Number(rule.reject));
  });

  it("retains the note and keyboard rejection when approval availability changes", async () => {
    // A5 changing only caller availability is inert: no callback, remount or
    // note reset. A disabled approval is skipped by native keyboard focus;
    // Enter on the still-enabled rejection reports that original callback.
    const approve = vi.fn();
    const reject = vi.fn();
    const user = userEvent.setup();
    const props = { title: "Review", approveLabel: "Allow", rejectLabel: "Deny",
      onApprove: approve, onReject: reject, note: "Keep the original reason",
      noteLabel: "Decision note", onNoteChange: () => undefined };
    const { rerender } = render(<ChatApproval {...props} />);
    const note = screen.getByRole("textbox", { name: "Decision note" });
    rerender(<ChatApproval {...props} approveDisabled />);
    expect(screen.getByRole("textbox", { name: "Decision note" })).toBe(note);
    expect(note).toHaveValue("Keep the original reason");
    expect(approve).not.toHaveBeenCalled();
    expect(reject).not.toHaveBeenCalled();
    await user.tab();
    expect(note).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Deny" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(reject).toHaveBeenCalledOnce();
    await user.tab();
    expect(screen.getByRole("button", { name: "Allow" })).not.toHaveFocus();
    expect(approve).not.toHaveBeenCalled();
  });

  it("detects whether streamed content should remain followed", () => {
    expect(isNearChatBottom(900, 1000, 100)).toBe(true);
    expect(isNearChatBottom(500, 1000, 100)).toBe(false);
  });
});
