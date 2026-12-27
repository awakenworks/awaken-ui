import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChatMarkdown, hasMarkdown, renderSafeMarkdown } from "../src/ai/markdown.js";
import { CommandPalette, DataGrid, SegmentedControl } from "../src/core/index.js";
import { GlassBoxPipelineRail, GlassBoxProposalCard } from "../src/glassbox/index.js";
import { createCopilotConversationStore, useCopilotConversations } from "../src/headless/index.js";
import { WizardStepper } from "../src/workbench/index.js";

describe("@awaken/ui v0.43 upgrades (DataGrid, CopilotStore, GlassBox testIds, SegmentedControl, WizardStepper, Markdown subpath)", () => {
  it("DataGrid safely wraps non-tbody renderLoading in tbody/tr/td and applies nowrap, sticky, and filterChips", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { rerender } = render(
      <DataGrid
        aria-label="Test grid"
        rows={[]}
        loading
        rowKey={(r: { id: string; name: string }) => r.id}
        filterChips={<span data-testid="inline-filter-chip">Active only</span>}
        renderLoading={() => <div data-testid="custom-loading-div">Loading rows...</div>}
        columns={[
          { key: "name", header: "Name", cell: (r) => r.name, sticky: "start" },
          { key: "actions", header: "Actions", cell: () => "Edit", nowrap: true, sticky: "end" },
        ]}
      />,
    );

    const loadingDiv = screen.getByTestId("custom-loading-div");
    expect(loadingDiv.closest("td")?.getAttribute("colspan")).toBe("2");
    expect(loadingDiv.closest("tbody")).not.toBeNull();
    expect(screen.getByTestId("inline-filter-chip")).toBeInTheDocument();
    expect(errorSpy).not.toHaveBeenCalled();

    rerender(
      <DataGrid
        aria-label="Test grid"
        rows={[{ id: "1", name: "Orders" }]}
        loading={false}
        rowKey={(r: { id: string; name: string }) => r.id}
        columns={[
          { key: "name", header: "Name", cell: (r) => r.name, sticky: "start" },
          { key: "actions", header: "Actions", cell: () => "Edit", nowrap: true, sticky: "end" },
        ]}
      />,
    );

    const actionHeader = screen.getByRole("columnheader", { name: "Actions" });
    expect(actionHeader).toHaveAttribute("data-nowrap", "true");
    expect(actionHeader).toHaveAttribute("data-sticky", "end");
    const nameCell = screen.getByRole("cell", { name: "Orders" });
    expect(nameCell).toHaveAttribute("data-sticky", "start");
    errorSpy.mockRestore();
  });

  it("createCopilotConversationStore keeps two mounted useCopilotConversations consumers synchronized", () => {
    const sharedStore = createCopilotConversationStore([
      { id: "c1", title: "Initial thread", messageCount: 1 },
    ]);

    function FullPageView() {
      const { conversations, createConversation, removeConversation } = useCopilotConversations({
        store: sharedStore,
      });
      return (
        <div>
          <span data-testid="page-count">{conversations.length}</span>
          <button type="button" onClick={() => createConversation({ id: "c2", title: "Synced thread" })}>
            Add
          </button>
          <button type="button" onClick={() => removeConversation("c1")}>
            Remove
          </button>
        </div>
      );
    }

    function DockView() {
      const { conversations, activeId } = useCopilotConversations({ store: sharedStore });
      return (
        <div>
          <span data-testid="dock-count">{conversations.length}</span>
          <span data-testid="dock-active">{activeId}</span>
          {conversations.map((c) => (
            <span key={c.id}>{c.title}</span>
          ))}
        </div>
      );
    }

    render(
      <>
        <FullPageView />
        <DockView />
      </>,
    );

    expect(screen.getByTestId("dock-count")).toHaveTextContent("1");
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByTestId("dock-count")).toHaveTextContent("2");
    expect(screen.getByTestId("dock-active")).toHaveTextContent("c2");
    expect(screen.getByText("Synced thread")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(screen.getByTestId("dock-count")).toHaveTextContent("1");
  });

  it("exposes first-class testIds on GlassBoxPipelineRail, GlassBoxProposalCard, and CommandPalette", () => {
    render(
      <>
        <GlassBoxPipelineRail
          defaultExpanded
          testIds={{ toggle: "rail-toggle", grid: "rail-grid" }}
          stages={[
            { id: "s1", title: "Probe", state: "done", testId: "stage-probe" },
            { id: "s2", title: "Guard", state: "warn", testId: "stage-guard" },
          ]}
        />
        <GlassBoxProposalCard
          status="attention"
          isException
          headline="Select resolution"
          testIds={{ toggle: "proposal-toggle", branches: "proposal-branches" }}
          branches={[
            { branchKey: "A", title: "Auto-infer", recommended: true, testId: "branch-A" },
          ]}
          onSelectBranch={vi.fn()}
        />
        <CommandPalette
          open
          onOpenChange={vi.fn()}
          data-testid="palette-dialog"
          testIds={{ input: "palette-input", list: "palette-list" }}
          items={[{ id: "i1", label: "Open overview" }]}
          onSelect={vi.fn()}
        />
      </>,
    );

    expect(screen.getByTestId("rail-toggle")).toBeInTheDocument();
    expect(screen.getByTestId("rail-grid")).toBeInTheDocument();
    expect(screen.getByTestId("stage-probe")).toBeInTheDocument();
    expect(screen.getByTestId("stage-guard")).toBeInTheDocument();
    expect(screen.getByTestId("proposal-toggle")).toBeInTheDocument();
    expect(screen.getByTestId("proposal-branches")).toBeInTheDocument();
    expect(screen.getByTestId("branch-A")).toBeInTheDocument();
    expect(screen.getByTestId("palette-dialog")).toBeInTheDocument();
    expect(screen.getByTestId("palette-input")).toBeInTheDocument();
    expect(screen.getByTestId("palette-list")).toBeInTheDocument();
  });

  it("SegmentedControl supports size, radiogroup/tablist ARIA semantics, icons, badges, and testIds", () => {
    const onChange = vi.fn();
    render(
      <SegmentedControl
        data-testid="policy-mode"
        size="sm"
        role="radiogroup"
        ariaLabel="Policy mode"
        value="auto"
        onChange={onChange}
        options={[
          { value: "auto", label: "Auto", badge: 2, testId: "opt-auto" },
          { value: "strict", label: "Strict", testId: "opt-strict" },
        ]}
      />,
    );

    expect(screen.getByTestId("policy-mode")).toHaveAttribute("data-size", "sm");
    expect(screen.getByRole("radiogroup", { name: "Policy mode" })).toBeInTheDocument();
    expect(screen.getByTestId("opt-auto")).toHaveAttribute("role", "radio");
    expect(screen.getByTestId("opt-auto")).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByTestId("opt-strict"));
    expect(onChange).toHaveBeenCalledWith("strict");
  });

  it("WizardStepper marks active step with aria-current and allows clicking completed steps", () => {
    const onStepSelect = vi.fn();
    render(
      <WizardStepper
        data-testid="ingest-stepper"
        ariaLabel="Wizard progress"
        onStepSelect={onStepSelect}
        returnHint="Back"
        steps={[
          { id: "select", title: "Select", state: "done", testId: "step-select" },
          { id: "map", title: "Map", description: "Align fields", state: "active", testId: "step-map" },
          { id: "publish", title: "Publish", state: "idle", testId: "step-publish" },
        ]}
      />,
    );

    expect(screen.getByTestId("step-map")).toHaveAttribute("aria-current", "step");
    fireEvent.click(screen.getByRole("button", { name: /Select/ }));
    expect(onStepSelect).toHaveBeenCalledWith("select", 0);
    expect(screen.getByTestId("step-publish").querySelector("button")).toBeNull();
  });

  it("exports ChatMarkdown, hasMarkdown, and renderSafeMarkdown from the dedicated ai/markdown entrypoint", () => {
    expect(hasMarkdown("**bold**")).toBe(true);
    expect(renderSafeMarkdown("**bold**")).toContain("<strong>bold</strong>");
    render(
      <ChatMarkdown
        body="Hello **world**"
        copyCodeLabel="Copy"
        copiedCodeLabel="Copied"
        copyFailedLabel="Failed"
      />,
    );
    expect(screen.getByText("world").tagName).toBe("STRONG");
  });
});
