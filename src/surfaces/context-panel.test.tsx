import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ContextPanel } from "./context-panel.js";
import { ContextReturnBar } from "../navigation/context-return-bar.js";
import { KeepAliveTabs } from "../navigation/keep-alive-tabs.js";
import { StreamConnectionPill } from "../feedback/stream-connection-pill.js";
import { DelegationStamp } from "../glassbox/delegation-stamp.js";
import { useEffect, useState } from "react";

/**
 * Cause/Effect tests for 0.24.0 best-practice primitives:
 * - CP-1: ContextPanel orders attention -> unknown -> rest, preserves safe links, blocks javascript: hrefs
 * - CR-1: ContextReturnBar preserves validated relative return URLs, strips unsafe schemes, clears focus
 * - KA-1: KeepAliveTabs preserves input drafts across switches and pauses hidden Activity effects
 * - SC-1: StreamConnectionPill hides on idle, surfaces honest reconnect/degraded states
 * - DS-1: DelegationStamp supports product-neutral i18n labels without hardcoded Chinese
 */
describe("0.24.0 best-practice primitives", () => {
  it("CP-1: ContextPanel orders attention & unknown first, renders safe native links and causal hints", () => {
    const onOpen = vi.fn();
    render(
      <ContextPanel
        title="Capabilities"
        rows={[
          { id: "ok", label: "Runtime", value: "Ready", status: "connected", href: "/w/1/runtime" },
          { id: "unk", label: "Credentials", value: "Unverified", status: "unknown", onOpen },
          { id: "bad", label: "Provider", value: "Missing key", status: "attention", causalHint: "Unblocks 2 workflows", href: "javascript:alert(1)" },
        ]}
      />,
    );

    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveAttribute("data-status", "attention");
    expect(items[1]).toHaveAttribute("data-status", "unknown");
    expect(items[2]).toHaveAttribute("data-status", "connected");
    expect(screen.getByText("Unblocks 2 workflows")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Runtime/ })).toHaveAttribute("href", "/w/1/runtime");
    expect(screen.queryByRole("link", { name: /Provider/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Credentials/ }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("CR-1: ContextReturnBar renders validated return links, rejects unsafe schemes, and clears focus", () => {
    const onClear = vi.fn();
    const { rerender } = render(
      <ContextReturnBar
        returnHref="/w/1/issues?state_group=waiting"
        returnLabel="Back to Issues"
        focusLabel="Stage"
        focusValue="Waiting"
        onClearFocus={onClear}
      />,
    );

    expect(screen.getByRole("link", { name: "Back to Issues" })).toHaveAttribute(
      "href",
      "/w/1/issues?state_group=waiting",
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear filter" }));
    expect(onClear).toHaveBeenCalledTimes(1);

    rerender(<ContextReturnBar returnHref="javascript:alert(1)" />);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("KA-1: KeepAliveTabs preserves unsent form state and pauses hidden effects via React 19 Activity", () => {
    const activeEffects: string[] = [];
    function TabOne() {
      const [val, setVal] = useState("");
      useEffect(() => {
        activeEffects.push("mount:one");
        return () => { activeEffects.push("cleanup:one"); };
      }, []);
      return <input aria-label="Tab one draft" value={val} onChange={(e) => setVal(e.target.value)} />;
    }

    function Harness() {
      const [tab, setTab] = useState<"one" | "two">("one");
      return (
        <KeepAliveTabs
          value={tab}
          onValueChange={setTab}
          listLabel="Workbench sections"
          items={[
            { value: "one", label: "First", render: () => <TabOne /> },
            { value: "two", label: "Second", render: () => <p>Second content</p> },
          ]}
        />
      );
    }

    render(<Harness />);
    fireEvent.change(screen.getByLabelText("Tab one draft"), { target: { value: "kept draft" } });
    expect(activeEffects).toEqual(["mount:one"]);

    fireEvent.click(screen.getByRole("tab", { name: "Second" }));
    expect(screen.getByText("Second content")).toBeVisible();
    // React 19 Activity cleans up hidden tab's effect instead of leaking polling!
    expect(activeEffects).toEqual(["mount:one", "cleanup:one"]);

    fireEvent.click(screen.getByRole("tab", { name: "First" }));
    expect(screen.getByLabelText("Tab one draft")).toHaveValue("kept draft");
    expect(activeEffects).toEqual(["mount:one", "cleanup:one", "mount:one"]);
  });

  it("SC-1 & DS-1: StreamConnectionPill and DelegationStamp honor custom i18n labels", () => {
    const onReconnect = vi.fn();
    const { rerender, container } = render(<StreamConnectionPill status="idle" />);
    expect(container).toBeEmptyDOMElement();

    rerender(
      <StreamConnectionPill
        status="reconnecting"
        attempt={3}
        onReconnect={onReconnect}
        labels={{ statuses: { reconnecting: "Reconnecting stream" }, reconnectAction: "Retry now" }}
      />,
    );
    expect(screen.getByText("Reconnecting stream (#3)")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry now" }));
    expect(onReconnect).toHaveBeenCalledTimes(1);

    const onPause = vi.fn();
    const onTakeOver = vi.fn();
    render(
      <DelegationStamp
        accountableName="Alice"
        state="delegated_running"
        executorName="Triage Agent"
        canControl
        onPause={onPause}
        onTakeOver={onTakeOver}
        labels={{
          states: { delegated_running: { prefix: "Delegated" } },
          pauseAction: "Pause agent",
          takeOverAction: "Take control",
        }}
      />,
    );
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("Delegated · Triage Agent")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pause agent" }));
    fireEvent.click(screen.getByRole("button", { name: "Take control" }));
    expect(onPause).toHaveBeenCalledTimes(1);
    expect(onTakeOver).toHaveBeenCalledTimes(1);
  });
});
