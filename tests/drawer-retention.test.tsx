import { useEffect, useRef, useState } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AlertDialog, ConfirmProvider, Drawer, useConfirm } from "../src/index.js";

describe("retained Drawer", () => {
  it("retains one child and its draft through inline, overlay, close and reopen", async () => {
    // DT-DRAWER R1 inline -> modal overlay -> closed -> inline keeps the same
    // React child and uncontrolled input; R2 host placement changes only DOM,
    // never mounts another transport/effect instance. Default modal tests stay
    // owned by dialog.test; this is the additive retained presentation case.
    const mounted = vi.fn(); const unmounted = vi.fn();
    function Content() {
      useEffect(() => { mounted(); return unmounted; }, []);
      return <input aria-label="Retained draft" defaultValue="Original" />;
    }
    const slot = document.createElement("div"); document.body.append(slot);
    const props = { title: "Retained editor", closeLabel: "Close editor", keepMounted: true,
      onOpenChange: vi.fn(), inlineContainer: slot, children: <Content /> };
    const view = render(<Drawer {...props} open presentation="inline" />);
    const input = screen.getByLabelText("Retained draft");
    await userEvent.type(input, " changed");
    expect(slot).toContainElement(input);
    view.rerender(<Drawer {...props} open presentation="overlay" />);
    expect(slot).not.toContainElement(input);
    expect(screen.getByLabelText("Retained draft")).toBe(input);
    view.rerender(<Drawer {...props} open={false} presentation="overlay" />);
    expect(screen.queryByRole("textbox", { name: "Retained draft" })).not.toBeInTheDocument();
    view.rerender(<Drawer {...props} open presentation="inline" />);
    expect(slot).toContainElement(input);
    expect(screen.getByLabelText("Retained draft")).toHaveValue("Original changed");
    expect(mounted).toHaveBeenCalledTimes(1); expect(unmounted).not.toHaveBeenCalled();
    view.unmount(); slot.remove(); expect(unmounted).toHaveBeenCalledTimes(1);
  });

  it("confines non-modal Escape to its focused popup and restores the exact opener", async () => {
    // DT-DRAWER R3 nonmodal + outside focus/Escape -> leave editor open, no
    // focus steal; R4 popup focus/Escape -> one close and original opener;
    // R5 reopening retains the exact node/draft. No product keyboard listener.
    function Example() {
      const [open, setOpen] = useState(false);
      const opener = useRef<HTMLButtonElement>(null);
      return <><button ref={opener} onClick={() => setOpen(true)}>Open retained editor</button>
        <input aria-label="Other page field" />
        <Drawer open={open} onOpenChange={setOpen} title="Local editor" closeLabel="Close local editor"
          modal={false} keepMounted closeOnOutsidePress={false} restoreFocusTo={opener}>
          <input aria-label="Editor value" defaultValue="Unsent" />
        </Drawer></>;
    }
    const user = userEvent.setup(); render(<Example />);
    const opener = screen.getByRole("button", { name: "Open retained editor" });
    await user.click(opener);
    const input = screen.getByLabelText("Editor value"); await user.type(input, " draft");
    const outside = screen.getByLabelText("Other page field"); await user.click(outside);
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog", { name: "Local editor" })).toBeVisible(); expect(outside).toHaveFocus();
    await user.click(input); await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Local editor" })).not.toBeInTheDocument());
    await waitFor(() => expect(opener).toHaveFocus());
    await user.click(opener); expect(screen.getByLabelText("Editor value")).toBe(input);
    expect(input).toHaveValue("Unsent draft");
  });

  it("does not trap desktop inline focus or treat Escape as collapse", async () => {
    // DT-DRAWER R6 inline dock + Tab/outside focus/Escape -> no dismissal or
    // background inert behavior. The explicit close control remains an action.
    const change = vi.fn(); const user = userEvent.setup();
    render(<><Drawer open presentation="inline" onOpenChange={change} title="Dock" closeLabel="Close dock"><input aria-label="Dock input" /></Drawer><input aria-label="Main input" /></>);
    await user.click(screen.getByLabelText("Dock input")); await user.keyboard("{Escape}");
    await user.click(screen.getByLabelText("Main input")); expect(screen.getByLabelText("Main input")).toHaveFocus();
    expect(change).not.toHaveBeenCalled();
    await user.click(within(screen.getByRole("region", { name: "Dock" })).getByRole("button", { name: "Close dock" }));
    expect(change).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("uses the original scoped dismissal and return owner for optional inline details", async () => {
    // DT-DRAWER R7 dismissible inline -> focus inside, no modal/background
    // trap; R8 outside Escape -> no close; R9 inside Escape -> one close and
    // exact caller opener. R6 above still owns the default persistent behavior.
    function Example() {
      const [open, setOpen] = useState(false);
      const opener = useRef<HTMLButtonElement>(null);
      return <><button ref={opener} onClick={() => setOpen(true)}>Open detail</button><input aria-label="Outside detail" />
        <Drawer open={open} onOpenChange={setOpen} presentation="inline" inlineBehavior="dismissible" keepMounted
          title="Inline detail" closeLabel="Close detail" restoreFocusTo={opener}><input aria-label="Detail draft" defaultValue="Retained" /></Drawer></>;
    }
    const user = userEvent.setup(); render(<Example />);
    const opener = screen.getByRole("button", { name: "Open detail" });
    await user.click(opener);
    const detail = screen.getByRole("region", { name: "Inline detail" });
    await waitFor(() => expect(detail).toContainElement(document.activeElement as HTMLElement));
    const outside = screen.getByLabelText("Outside detail"); await user.click(outside);
    await user.keyboard("{Escape}"); expect(detail).toBeVisible(); expect(outside).toHaveFocus();
    await user.click(screen.getByLabelText("Detail draft")); await user.keyboard("{Escape}");
    await waitFor(() => expect(detail).not.toBeVisible());
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it("resolves a changed explicit return target only when inline details close", async () => {
    // DT-DRAWER R10 removed opener -> caller-selected stable fallback; R11
    // declined close -> retained popup/draft, with no premature focus return.
    const user = userEvent.setup();
    const opener = document.createElement("button"); document.body.append(opener);
    const fallback = document.createElement("h1"); fallback.tabIndex = -1; document.body.append(fallback);
    const target = { get current() { return opener.isConnected ? opener : fallback; } };
    const change = vi.fn(() => false);
    const props = { title: "Fenced detail", closeLabel: "Close fenced detail", presentation: "inline" as const, inlineBehavior: "dismissible" as const,
      restoreFocusTo: target, onOpenChange: change, children: <input aria-label="Fenced draft" /> };
    const view = render(<Drawer {...props} open />);
    const input = screen.getByLabelText("Fenced draft"); await user.type(input, "unsent"); opener.remove();
    await user.keyboard("{Escape}"); expect(change).toHaveBeenCalledOnce();
    expect(input).toBeVisible(); expect(input).toHaveFocus(); expect(input).toHaveValue("unsent");
    view.rerender(<Drawer {...props} onOpenChange={() => undefined} open={false} />);
    await waitFor(() => expect(fallback).toHaveFocus());
    view.unmount(); fallback.remove();
  });

  it("leaves a nested confirmation's Escape with its own popup", async () => {
    // DT-DRAWER R12 a focused nested confirmation -> only that popup closes;
    // the retained detail remains open and keeps its child/draft instance.
    function Content() {
      const confirm = useConfirm();
      return <button onClick={() => void confirm({ title: "Confirm detail", confirmLabel: "Proceed", cancelLabel: "Keep" })}>Open inner confirmation</button>;
    }
    const change = vi.fn(); const user = userEvent.setup();
    const view = render(<ConfirmProvider><Drawer open keepMounted onOpenChange={change} presentation="inline" inlineBehavior="dismissible" title="Outer detail" closeLabel="Close outer"><Content /></Drawer></ConfirmProvider>);
    await user.click(screen.getByRole("button", { name: "Open inner confirmation" }));
    expect(screen.getByRole("alertdialog", { name: "Confirm detail" })).toBeVisible();
    await waitFor(() => expect(screen.getByRole("button", { name: "Keep" })).toHaveFocus());
    view.rerender(<ConfirmProvider><Drawer open keepMounted onOpenChange={change} presentation="overlay" inlineBehavior="dismissible" title="Outer detail" closeLabel="Close outer"><Content /></Drawer></ConfirmProvider>);
    expect(screen.getByRole("alertdialog", { name: "Confirm detail" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Keep" })).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    const resumed = screen.getByRole("dialog", { name: "Outer detail" });
    expect(resumed).toBeVisible();
    expect(resumed).toHaveAttribute("aria-modal", "true");
    expect(change).not.toHaveBeenCalled();
  });

  it("yields through body focus and a refused higher close, then resumes its original scope", async () => {
    // DT-DRAWER R13 open dock + higher modal + responsive modal request ->
    // upper stays accessible, lower yields even during transient body focus.
    // R14 refused upper close -> no lower promotion; R15 accepted upper close
    // -> lower modal resumes and eventually returns its ORIGINAL opener.
    // R16 a closed keepMounted peer is not an active modal boundary.
    function Example({ overlay = false, acceptsClose = false }) {
      const [open, setOpen] = useState(false);
      const [higher, setHigher] = useState(false);
      return <><button onClick={() => setOpen(true)}>Open scope</button>
        <Drawer open={open} onOpenChange={setOpen} keepMounted presentation={overlay ? "overlay" : "inline"} inlineBehavior="dismissible" title="Lower detail" closeLabel="Close lower">
          <input aria-label="Lower draft" /><button onClick={() => setHigher(true)}>Open covering confirmation</button>
        </Drawer>
        <AlertDialog open={higher} onOpenChange={next => { if (!acceptsClose) return false; setHigher(next); }}
          onConfirm={() => undefined} title="Covering confirmation" cancelLabel="Keep scope" confirmLabel="Apply" />
        <Drawer open={false} keepMounted title="Dormant peer" closeLabel="Close dormant" onOpenChange={() => undefined}>Closed content</Drawer>
      </>;
    }
    const user = userEvent.setup(); const view = render(<Example />);
    const opener = screen.getByRole("button", { name: "Open scope" });
    await user.click(opener);
    const lower = screen.getByRole("region", { name: "Lower detail" });
    await user.type(screen.getByLabelText("Lower draft"), "retained");
    await user.click(screen.getByRole("button", { name: "Open covering confirmation" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Keep scope" })).toHaveFocus());
    view.rerender(<Example overlay />);
    expect(lower).not.toHaveAttribute("aria-modal", "true");
    (document.activeElement as HTMLElement).blur();
    expect(lower).not.toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("alertdialog", { name: "Covering confirmation" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Keep scope" }));
    expect(screen.getByRole("alertdialog")).toBeVisible();
    expect(lower).not.toHaveAttribute("aria-modal", "true");
    view.rerender(<Example overlay acceptsClose />);
    await user.click(screen.getByRole("button", { name: "Keep scope" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(lower).toBeVisible();
    await waitFor(() => expect(lower).toHaveAttribute("aria-modal", "true"));
    const input = screen.getByLabelText("Lower draft"); expect(input).toHaveValue("retained");
    await user.click(input); await user.keyboard("{Escape}");
    await waitFor(() => expect(opener).toHaveFocus());
    expect(lower).not.toHaveAttribute("aria-modal", "true");
  });
});
