import { act, render, renderHook, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AdaptiveDetailPanel,
  ChatDraftHandoffBanner,
  CopilotDock,
  useAdaptiveDetailPanel,
  useDraftHandoff,
  useMediaQuery,
  type IncomingDraftPrompt,
} from "../index.js";

function DraftHandoffHarness({
  initialDraft = "Existing unsent text",
  incoming,
  onResolved,
}: {
  initialDraft?: string;
  incoming: IncomingDraftPrompt | null;
  onResolved?: () => void;
}) {
  const [draft, setDraft] = useState(initialDraft);
  const handoff = useDraftHandoff({
    draft,
    setDraft,
    incomingDraft: incoming,
    ...(onResolved ? { onResolved } : {}),
  });
  return (
    <div>
      <ChatDraftHandoffBanner
        conflict={handoff.conflict}
        onReplace={handoff.replaceWithIncoming}
        onKeep={handoff.keepCurrentDraft}
      />
      <div data-testid="draft">{draft}</div>
    </div>
  );
}

/**
 * Cause/Effect Decision Table for AdaptiveDetailPanel, CopilotDock & DraftHandoff:
 * - CD-1: AdaptiveDetailPanel returns null when closed & !keepMounted; retains child state across inline <-> overlay
 * - CD-2: AdaptiveDetailPanel resolves live opener vs disconnected opener -> fallbackFocusTo
 * - CD-3: useDraftHandoff auto-applies to empty draft, ignores blank/identical, guards non-empty draft with Replace/Keep
 * - CD-4: CopilotDock supports inline/overlay presentation, data-yield-auxiliary, and !keepMounted unmount
 * - CD-5: CopilotDock announces route/context switches cleanly with custom formatter and dismiss control
 * - CD-6: useMediaQuery reacts to matchMedia change events and detaches listener on unmount
 */
describe("AdaptiveDetailPanel + CopilotDock + ChatDraftHandoffBanner", () => {
  it("CD-1: hides when closed (!keepMounted) and preserves child input across inline <-> overlay", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [open, setOpen] = useState(false);
      const [mode, setMode] = useState<"inline" | "overlay">("inline");
      const [value, setValue] = useState("");
      return (
        <div>
          <button type="button" onClick={() => setOpen((o) => !o)}>Toggle open</button>
          <button type="button" onClick={() => setMode((m) => (m === "inline" ? "overlay" : "inline"))}>
            Toggle mode
          </button>
          <AdaptiveDetailPanel
            open={open}
            onOpenChange={setOpen}
            title="Run detail"
            closeLabel="Close detail"
            forcePresentation={mode}
          >
            <input aria-label="Notes" value={value} onChange={(e) => setValue(e.target.value)} />
          </AdaptiveDetailPanel>
        </div>
      );
    }

    render(<Harness />);
    expect(screen.queryByLabelText("Notes")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Toggle open" }));
    await user.type(screen.getByLabelText("Notes"), "Preserved draft");
    await user.click(screen.getByRole("button", { name: "Toggle mode" }));
    expect(screen.getByLabelText("Notes")).toHaveValue("Preserved draft");
  });

  it("CD-2: falls back to fallbackFocusTo when original opener is disconnected", () => {
    const detached = document.createElement("button");
    const connected = document.createElement("h1");
    document.body.appendChild(connected);

    const { result } = renderHook(() => {
      const opener = useRef<HTMLElement | null>(detached);
      const fallback = useRef<HTMLElement | null>(connected);
      return useAdaptiveDetailPanel({
        open: true,
        forcePresentation: "inline",
        restoreFocusTo: opener,
        fallbackFocusTo: fallback,
      });
    });

    expect(result.current.effectiveRestoreFocusTo.current).toBe(connected);
    connected.remove();
  });

  it("CD-3: handles empty auto-apply, Keep current, and Replace draft without auto-sending", async () => {
    const user = userEvent.setup();
    const onResolved = vi.fn();

    // Empty draft -> auto-applies immediately with zero conflict banner
    const { unmount } = render(
      <DraftHandoffHarness
        initialDraft=""
        incoming={{ id: "d-empty", text: "Auto-filled prompt" }}
        onResolved={onResolved}
      />,
    );
    expect(screen.getByTestId("draft")).toHaveTextContent("Auto-filled prompt");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(onResolved).toHaveBeenCalledTimes(1);
    unmount();

    // Conflict -> Keep current preserves original
    const onKeepResolved = vi.fn();
    const keepView = render(
      <DraftHandoffHarness
        initialDraft="My draft"
        incoming={{ id: "d-keep", text: "Incoming prompt" }}
        onResolved={onKeepResolved}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(/unsent draft/i);
    await user.click(screen.getByRole("button", { name: "Keep current" }));
    expect(screen.getByTestId("draft")).toHaveTextContent("My draft");
    expect(onKeepResolved).toHaveBeenCalledTimes(1);
    keepView.unmount();

    // Conflict -> Replace draft overwrites safely on user click
    render(<DraftHandoffHarness initialDraft="My draft" incoming={{ id: "d-replace", text: "New Cmd+K prompt" }} />);
    await user.click(screen.getByRole("button", { name: "Replace draft" }));
    expect(screen.getByTestId("draft")).toHaveTextContent("New Cmd+K prompt");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("CD-4 & CD-5: tracks context switches in CopilotDock with custom labels and unmount support", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <CopilotDock
        open={false}
        keepMounted={false}
        onOpenChange={vi.fn()}
        title="Assistant"
        forcePresentation="inline"
      >
        <p>Hidden thread</p>
      </CopilotDock>,
    );
    expect(screen.queryByText("Hidden thread")).not.toBeInTheDocument();

    rerender(
      <CopilotDock
        open
        onOpenChange={vi.fn()}
        title="Assistant"
        forcePresentation="inline"
        activeContextLabel="Issues"
        labels={{
          formatContextSwitch: (name) => `已切换至 ${name}`,
          dismissContextSwitchLabel: "知道了",
        }}
      >
        <p>Live thread</p>
      </CopilotDock>,
    );
    expect(screen.getByText("Live thread")).toBeInTheDocument();

    rerender(
      <CopilotDock
        open
        onOpenChange={vi.fn()}
        title="Assistant"
        forcePresentation="inline"
        activeContextLabel="Runs"
        labels={{
          formatContextSwitch: (name) => `已切换至 ${name}`,
          dismissContextSwitchLabel: "知道了",
        }}
      >
        <p>Live thread</p>
      </CopilotDock>,
    );

    expect(screen.getByText("已切换至 Runs")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "知道了" }));
    expect(screen.queryByText("已切换至 Runs")).not.toBeInTheDocument();
  });

  it("CD-6: subscribes to matchMedia changes and cleans up on unmount", () => {
    let listener: (() => void) | null = null;
    let matches = false;
    const addEventListener = vi.fn((_ev: string, fn: () => void) => { listener = fn; });
    const removeEventListener = vi.fn();
    const origMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn(() => ({
      get matches() { return matches; },
      media: "(min-width: 80rem)",
      onchange: null,
      addEventListener,
      removeEventListener,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;

    try {
      const { result, unmount } = renderHook(() => useMediaQuery("(min-width: 80rem)"));
      expect(result.current).toBe(false);

      act(() => {
        matches = true;
        listener?.();
      });
      expect(result.current).toBe(true);

      unmount();
      expect(removeEventListener).toHaveBeenCalledTimes(1);
    } finally {
      window.matchMedia = origMatchMedia;
    }
  });

  it("CD-7: handles Escape dismissal focus return in AdaptiveDetailPanel, overlay CopilotDock, and blank/identical drafts", async () => {
    const user = userEvent.setup();

    function DismissibleHarness() {
      const [open, setOpen] = useState(false);
      const openerRef = useRef<HTMLButtonElement | null>(null);
      return (
        <div>
          <button ref={openerRef} type="button" onClick={() => setOpen(true)}>Open detail</button>
          <AdaptiveDetailPanel
            open={open}
            onOpenChange={setOpen}
            title="Item detail"
            closeLabel="Close item detail"
            forcePresentation="inline"
            inlineBehavior="dismissible"
            restoreFocusTo={openerRef}
          >
            <button type="button">Inside action</button>
          </AdaptiveDetailPanel>
        </div>
      );
    }

    const { unmount } = render(<DismissibleHarness />);
    const opener = screen.getByRole("button", { name: "Open detail" });
    await user.click(opener);
    expect(screen.getByRole("button", { name: "Inside action" })).toBeVisible();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: "Inside action" })).not.toBeInTheDocument();
    expect(document.activeElement).toBe(opener);
    unmount();

    // CopilotDock overlay presentation + close callback
    const onOpenChange = vi.fn();
    const dockOverlay = render(
      <CopilotDock
        open
        onOpenChange={onOpenChange}
        title="Overlay Copilot"
        forcePresentation="overlay"
      >
        <p>Narrow screen body</p>
      </CopilotDock>,
    );
    expect(screen.getByText("Narrow screen body")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Close assistant" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    dockOverlay.unmount();

    // Blank and identical drafts resolve silently without conflict
    const onResolved = vi.fn();
    const blankView = render(
      <DraftHandoffHarness initialDraft="Same text" incoming={{ id: "b1", text: "   " }} onResolved={onResolved} />,
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(onResolved).toHaveBeenCalledTimes(1);
    blankView.unmount();

    const onIdentical = vi.fn();
    render(
      <DraftHandoffHarness initialDraft="Same text" incoming={{ id: "b2", text: "Same text" }} onResolved={onIdentical} />,
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(onIdentical).toHaveBeenCalledTimes(1);
  });
});
