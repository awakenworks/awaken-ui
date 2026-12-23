import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  AiPatchPreview,
  type AiFieldPatch,
  type AiPatchProposal,
} from "../src/ai/index.js";
import {
  clampTaskProgressPct,
  isPatchBlocked,
  resolveInitialPatchSelection,
  useAiPatchSession,
  useTaskTrayController,
} from "../src/headless/index.js";
import { TaskTrayProvider, useTaskTray } from "../src/core/feedback/task-tray.js";
import { SuiteSwitcher } from "../src/suite/index.js";
import {
  Download,
  History,
  Layers,
  MapPin,
  Radar,
  ShieldAlert,
  SlidersHorizontal,
  Table2,
  Upload,
} from "../src/icons/index.js";

describe("SuiteSwitcher SPA renderLink and onSelect support", () => {
  it("renders custom SPA router links via renderLink and fires onSelect buttons without page reload", () => {
    const onSelectAgent = vi.fn();
    const onRouterClick = vi.fn();

    render(
      <SuiteSwitcher
        aria-label="Awaken Suite"
        currentLabel="Current console"
        renderLink={({ href, className, role, children }) => (
          <button
            className={className}
            data-router-href={href}
            onClick={() => onRouterClick(href)}
            role={role}
            type="button"
          >
            {children}
          </button>
        )}
        products={[
          { id: "field", label: "Awaken Field", isCurrent: true },
          { id: "agents", label: "Awaken Agents", onSelect: onSelectAgent },
          { id: "data", label: "Awaken Data", href: "/data/overview" },
        ]}
        destinations={[
          { id: "live", label: "Live Operations", href: "/live" },
          { id: "copilot", label: "Open Copilot", onSelect: onSelectAgent },
        ]}
        trigger={<button type="button">Switch product</button>}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Switch product" }));

    const dataLink = screen.getByRole("menuitem", { name: /Awaken Data/i });
    expect(dataLink).toHaveAttribute("data-router-href", "/data/overview");
    fireEvent.click(dataLink);
    expect(onRouterClick).toHaveBeenCalledWith("/data/overview");

    fireEvent.click(screen.getByRole("button", { name: "Switch product" }));
    const agentsBtn = screen.getByRole("menuitem", { name: /Awaken Agents/i });
    fireEvent.click(agentsBtn);
    expect(onSelectAgent).toHaveBeenCalledTimes(1);
  });
});

describe("TaskTray updateTask progress and locate action", () => {
  it("clamps progressPct cleanly and updates running task details in place", () => {
    expect(clampTaskProgressPct(undefined)).toBeUndefined();
    expect(clampTaskProgressPct(Number.NaN)).toBeUndefined();
    expect(clampTaskProgressPct(-12)).toBe(0);
    expect(clampTaskProgressPct(42.6)).toBe(43);
    expect(clampTaskProgressPct(140)).toBe(100);

    const { result } = renderHook(() => useTaskTrayController({ revealDelayMs: 0 }));
    act(() => {
      result.current.startTask({
        id: "pack-1",
        label: "Offline tile pack",
        detail: "0/100 tiles",
        progressPct: 0,
      });
    });
    expect(result.current.tasks[0]?.progressPct).toBe(0);

    act(() => {
      result.current.updateTask("pack-1", {
        detail: "65/100 tiles",
        progressPct: 65,
      });
    });
    expect(result.current.tasks[0]?.detail).toBe("65/100 tiles");
    expect(result.current.tasks[0]?.progressPct).toBe(65);
  });

  it("renders a determinate progressbar and invokes onLocate when provided", () => {
    const onLocate = vi.fn();

    function Driver() {
      const tray = useTaskTray();
      return (
        <div>
          <button
            type="button"
            onClick={() =>
              tray.startTask({
                id: "sync-1",
                label: "GIS layer sync",
                detail: "Downloading 40/100 tiles",
                progressPct: 40,
                onLocate,
              })
            }
          >
            Start
          </button>
          <button
            type="button"
            onClick={() =>
              tray.updateTask("sync-1", {
                detail: "Downloading 80/100 tiles",
                progressPct: 80,
              })
            }
          >
            Advance
          </button>
        </div>
      );
    }

    render(
      <TaskTrayProvider
        timings={{ revealDelayMs: 0 }}
        labels={{ locateAction: "Inspect job" }}
      >
        <Driver />
      </TaskTrayProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    const bar = screen.getByRole("progressbar", { name: "GIS layer sync" });
    expect(bar).toHaveAttribute("aria-valuenow", "40");
    expect(screen.getByText("Downloading 40/100 tiles")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Advance" }));
    expect(screen.getByRole("progressbar", { name: "GIS layer sync" })).toHaveAttribute(
      "aria-valuenow",
      "80",
    );

    fireEvent.click(screen.getByRole("button", { name: "Inspect job" }));
    expect(onLocate).toHaveBeenCalledTimes(1);
  });
});

describe("AiPatch deterministic guardrail blocking and display formatting", () => {
  type FieldKey = "name" | "altitude" | "nfz";
  const proposal: AiPatchProposal<FieldKey> = {
    id: "prop-guardrail-1",
    rationale: "Proposed route updates with deterministic safety verification",
    patches: [
      {
        field: "name",
        label: "Mission name",
        before: "Old patrol",
        after: "North tank patrol",
        guardrail: { severity: "ok", code: "NAME_OK", message: "Valid mission identifier" },
      },
      {
        field: "altitude",
        label: "Cruise altitude",
        before: "60",
        after: "110",
        displayBefore: "60 m AGL",
        displayAfter: "110 m AGL",
        guardrail: { severity: "warn", code: "WIND_MARGIN", message: "Verify upper-altitude wind speed" },
      },
      {
        field: "nfz",
        label: "No-fly zone override",
        before: "strict",
        after: "bypass",
        defaultSelected: true,
        guardrail: {
          severity: "blocked",
          code: "L3_NFZ_FORBIDDEN",
          message: "Deterministic redline forbids disabling no-fly zones",
        },
      },
    ],
  };

  it("never selects, toggles, or applies guardrail-blocked patches", () => {
    const blockedPatch = proposal.patches[2] as AiFieldPatch<FieldKey>;
    expect(isPatchBlocked(blockedPatch)).toBe(true);
    expect(resolveInitialPatchSelection(proposal.patches)).toEqual(["name", "altitude"]);

    const onApply = vi.fn();
    const { result } = renderHook(() =>
      useAiPatchSession<FieldKey>({
        proposal,
        getCurrentValues: () => ({ name: "Old patrol", altitude: "60", nfz: "strict" }),
        onApply,
      }),
    );

    expect(result.current.selectedFields).toEqual(["name", "altitude"]);
    expect(result.current.allSelected).toBe(true);

    act(() => {
      result.current.toggleField("nfz");
    });
    expect(result.current.selectedFields).toEqual(["name", "altitude"]);

    act(() => {
      result.current.clearAll();
    });
    expect(result.current.selectedFields).toEqual([]);

    act(() => {
      result.current.selectAll();
    });
    expect(result.current.selectedFields).toEqual(["name", "altitude"]);

    act(() => {
      result.current.applySelected();
    });
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onApply.mock.calls[0]?.[0]).toEqual({
      name: "North tank patrol",
      altitude: "110",
    });
  });

  it("renders blocked guardrail alert, disables its checkbox, and shows displayBefore/displayAfter", () => {
    render(
      <AiPatchPreview
        status="reviewing"
        proposal={proposal}
        selectedFields={["name", "altitude", "nfz"]}
        onToggleField={vi.fn()}
        onApply={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Deterministic redline forbids disabling no-fly zones",
    );
    expect(screen.getByText("60")).toBeTruthy();
    expect(screen.getByText("110")).toBeTruthy();
    expect(screen.getByText("m AGL")).toBeTruthy();

    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes[0]).not.toBeDisabled();
    expect(checkboxes[1]).not.toBeDisabled();
    expect(checkboxes[2]).toBeDisabled();
    expect(checkboxes[2]).not.toBeChecked();
  });
});

describe("Extended @awaken/ui/icons business icon coverage", () => {
  it("renders all newly added domain-neutral engineering icons", () => {
    const icons = [
      Download,
      History,
      Layers,
      MapPin,
      Radar,
      ShieldAlert,
      SlidersHorizontal,
      Table2,
      Upload,
    ];
    const { container } = render(
      <div>
        {icons.map((Icon, index) => (
          <Icon key={index} size={16} />
        ))}
      </div>,
    );
    expect(container.querySelectorAll("svg")).toHaveLength(icons.length);
  });
});
