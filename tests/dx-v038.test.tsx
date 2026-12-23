import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FAMILY_PALETTES } from "../src/brand/tokens.js";
import { SelectField, TextField } from "../src/core/forms/field.js";
import { BarChart3, PieChart, Plug, TrendingUp } from "../src/icons/index.js";
import {
  buildPaletteContrastPairs,
  loadContractTokens,
  runDesignSystemAudit,
} from "../src/testing/index.js";

const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

describe("v0.38.0 neutral visualization, form ergonomics, icons, and doctor upgrades", () => {
  it("declares 8-step neutral --ui-viz-1..8 and --ui-viz-*-soft tokens in contract.css", () => {
    const contract = loadContractTokens();
    for (let i = 1; i <= 8; i += 1) {
      expect(contract.has(`--ui-viz-${i}`)).toBe(true);
      expect(contract.has(`--ui-viz-${i}-soft`)).toBe(true);
    }
    const css = readFileSync(resolve(pkgRoot, "src/styles/contract.css"), "utf8");
    expect(css).toContain("--ui-viz-1:");
    expect(css).toContain("--ui-viz-8-soft:");
  });

  it("supports compact controlSize and inline layout on TextField and SelectField", () => {
    render(
      <div>
        <SelectField aria-label="View mode" inline controlSize="sm" defaultValue="all">
          <option value="all">All</option>
        </SelectField>
        <TextField aria-label="Filter code" inline controlSize="lg" defaultValue="abc" />
      </div>,
    );

    const select = screen.getByLabelText("View mode");
    expect(select).toHaveAttribute("data-size", "sm");
    expect(select.closest(".ui-field")).toHaveClass("ui-field--inline");

    const input = screen.getByLabelText("Filter code");
    expect(input).toHaveAttribute("data-size", "lg");
    expect(input.closest(".ui-field")).toHaveClass("ui-field--inline");
  });

  it("exports general-purpose chart and interaction icons from @awaken/ui/icons", () => {
    const { container } = render(
      <div>
        <BarChart3 />
        <TrendingUp />
        <PieChart />
        <Plug />
      </div>,
    );
    expect(container.querySelectorAll("svg")).toHaveLength(4);
  });

  it("provides buildPaletteContrastPairs and forbidNonEmptyRatchetBaseline in testing audit", () => {
    const pairs = [
      ...buildPaletteContrastPairs(FAMILY_PALETTES.data.light, "data-light"),
      ...buildPaletteContrastPairs(FAMILY_PALETTES.data.dark, "data-dark"),
    ];
    expect(pairs).toHaveLength(6);

    const clean = runDesignSystemAudit({
      contrastPairs: pairs,
      tokenUsage: {
        files: [{ path: "chart.css", content: ".bar { color: var(--ui-viz-1); }" }],
        ratchetBaseline: { maxViolationsByFile: {} },
        forbidNonEmptyRatchetBaseline: true,
      },
    });
    expect(clean.ok).toBe(true);

    const nonZero = runDesignSystemAudit({
      tokenUsage: {
        files: [{ path: "chart.css", content: ".bar { color: var(--ui-viz-1); }" }],
        ratchetBaseline: { maxViolationsByFile: { "legacy.css": 2 } },
        forbidNonEmptyRatchetBaseline: true,
      },
    });
    expect(nonZero.ok).toBe(false);
    expect(nonZero.tokenRatchetIssues.length).toBeGreaterThan(0);
  });

  it("flags deprecated core symbols and hand-rolled inline-confirm timers in awaken-ui-doctor", async () => {
    const doctorPath = resolve(pkgRoot, "scripts/doctor.mjs");
    const { runDoctor } = (await import(doctorPath)) as {
      runDoctor: (
        targets: string[],
        options?: { strict?: boolean },
      ) => { ok: boolean; warnings: Array<{ code: string; file?: string; message: string }> };
    };
    const dir = mkdtempSync(join(tmpdir(), "awaken-ui-doctor-v38-"));
    try {
      writeFileSync(
        join(dir, "LegacyPage.tsx"),
        [
          'import { AwakenUiProvider, Panel, EditorForm } from "@awaken/ui/core";',
          "export function LegacyPage() {",
          "  const setConfirmDelete = (_v: boolean) => {};",
          "  const arm = () => setTimeout(() => setConfirmDelete(false), 3500);",
          "  return [AwakenUiProvider, Panel, EditorForm, arm];",
          "}",
        ].join("\n"),
        "utf8",
      );
      const report = runDoctor([dir], { strict: true });
      expect(report.ok).toBe(false);
      const codes = report.warnings.map((w) => w.code);
      expect(codes).toContain("deprecated-core-symbol");
      expect(codes).toContain("hand-rolled-inline-confirm");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
