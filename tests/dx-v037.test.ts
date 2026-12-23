import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createBrandThemeCss } from "../src/brand/tokens.js";
import { enUSUiLabels } from "../src/i18n/en-us.js";
import { zhCNUiLabels } from "../src/i18n/zh-cn.js";
import {
  applyTokenRatchetBaseline,
  buildTokenRatchetBaseline,
  runDesignSystemAudit,
} from "../src/testing/index.js";

const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function collectKeyPaths(obj: unknown, prefix = ""): string[] {
  if (!obj || typeof obj !== "object") return [];
  const out: string[] = [];
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      out.push(...collectKeyPaths(value, path));
    } else {
      out.push(path);
    }
  }
  return out.sort();
}

describe("v0.37.0 DX optimizations", () => {
  it("exports unified @awaken/ui/styles/family.css and @awaken/ui/styles/preset-console.css", () => {
    const pkg = JSON.parse(readFileSync(resolve(pkgRoot, "package.json"), "utf8")) as {
      exports: Record<string, unknown>;
    };
    expect(pkg.exports["./styles/family.css"]).toBe("./dist/styles/family.css");
    expect(pkg.exports["./brand/family.css"]).toBe("./dist/styles/family.css");
    expect(pkg.exports["./styles/preset-console.css"]).toBe("./dist/styles/preset-console.css");

    const presetDist = resolve(pkgRoot, "dist/styles/preset-console.css");
    expect(existsSync(presetDist)).toBe(true);
    const presetCss = readFileSync(presetDist, "utf8");
    expect(presetCss).toContain("@layer awaken.tokens,awaken.base,awaken.components;");
    expect(presetCss).toContain("--ui-color-surface");
    expect(presetCss).toContain(".ui-suite-header");
  });

  it("ships complete built-in zhCNUiLabels and enUSUiLabels presets with 100% key parity", () => {
    const zhKeys = collectKeyPaths(zhCNUiLabels);
    const enKeys = collectKeyPaths(enUSUiLabels);
    expect(zhKeys.length).toBeGreaterThan(80);
    expect(zhKeys).toEqual(enKeys);
    expect(zhCNUiLabels.close).toBe("关闭");
    expect(zhCNUiLabels.dataGrid?.columnsButton).toBe("列显示");
    expect(zhCNUiLabels.aiAssist?.apply).toBe("应用所选");
    expect(zhCNUiLabels.canvasViewport?.fitView).toBe("适配画布");
    expect(enUSUiLabels.close).toBe("Close");
  });

  it("enforces progressive per-file ratchetBaseline in runDesignSystemAudit", () => {
    const dir = mkdtempSync(join(tmpdir(), "awaken-ui-ratchet-"));
    try {
      const srcDir = join(dir, "src");
      mkdirSync(srcDir, { recursive: true });
      const legacyCss = join(srcDir, "legacy.css");
      const newCss = join(srcDir, "new.css");
      const baselinePath = join(dir, "token-ratchet.json");

      writeFileSync(legacyCss, ".legacy { color: #123456; z-index: 99; }\n", "utf8");
      writeFileSync(newCss, ".clean { color: var(--ui-color-text); }\n", "utf8");

      // 1. Generate baseline via updateBaseline
      const initial = runDesignSystemAudit({
        tokenUsage: {
          dirs: [srcDir],
          baseDir: dir,
          disallowRawHexInExtensions: [".css"],
          disallowRawZIndex: true,
          ratchetBaseline: baselinePath,
          updateBaseline: true,
        },
      });
      expect(initial.ok).toBe(true);
      expect(initial.tokenRatchetIssues).toEqual([]);
      expect(existsSync(baselinePath)).toBe(true);

      // 2. Adding a violation in a new file fails immediately
      writeFileSync(newCss, ".bad { color: #abcdef; }\n", "utf8");
      const withNewViolation = runDesignSystemAudit({
        tokenUsage: {
          dirs: [srcDir],
          baseDir: dir,
          disallowRawHexInExtensions: [".css"],
          disallowRawZIndex: true,
          ratchetBaseline: baselinePath,
        },
      });
      expect(withNewViolation.ok).toBe(false);
      expect(withNewViolation.tokenRatchetIssues).toEqual([
        { file: "src/new.css", kind: "new_violations", count: 1, baseline: 0 },
      ]);

      // 3. Reducing legacy debt flags stale_baseline so cap tightens downward
      writeFileSync(newCss, ".clean { color: var(--ui-color-text); }\n", "utf8");
      writeFileSync(legacyCss, ".legacy { color: #123456; }\n", "utf8");
      const stale = runDesignSystemAudit({
        tokenUsage: {
          dirs: [srcDir],
          baseDir: dir,
          disallowRawHexInExtensions: [".css"],
          disallowRawZIndex: true,
          ratchetBaseline: baselinePath,
        },
      });
      expect(stale.ok).toBe(false);
      expect(stale.tokenRatchetIssues).toEqual([
        { file: "src/legacy.css", kind: "stale_baseline", count: 1, baseline: 2 },
      ]);

      // 4. Undefined CSS variables remain strictly unbaselined
      const evaluated = applyTokenRatchetBaseline(
        [
          { file: "src/legacy.css", kind: "undefined_token", value: "--missing", line: 1 },
          { file: "src/legacy.css", kind: "raw_hex", value: "#123456", line: 2 },
        ],
        buildTokenRatchetBaseline([{ file: "src/legacy.css", kind: "raw_hex", value: "#123456", line: 2 }]),
      );
      expect(evaluated.unbaselinedIssues).toHaveLength(1);
      expect(evaluated.ratchetIssues).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("diagnoses monolithic CSS, missing provider, theme bridge gaps, and auto-fixes safe issues in doctor", async () => {
    const doctorPath = resolve(pkgRoot, "scripts/doctor.mjs");
    const { runDoctor, fixDoctorIssues } = (await import(doctorPath)) as {
      runDoctor: (
        targets: string[],
        options?: { strict?: boolean },
      ) => {
        ok: boolean;
        rootImportFiles: string[];
        unusedStyleImports: Array<{ file: string; stylesheet: string }>;
        warnings: Array<{ code: string; file?: string; message: string }>;
      };
      fixDoctorIssues: (targets: string[]) => {
        fixedRootImports: boolean;
        removedUnusedStyles: Array<{ file: string; stylesheet: string }>;
        report: {
          ok: boolean;
          rootImportFiles: string[];
          unusedStyleImports: Array<{ file: string; stylesheet: string }>;
          warnings: Array<{ code: string; file?: string; message: string }>;
        };
      };
    };
    const dir = mkdtempSync(join(tmpdir(), "awaken-ui-doctor-"));
    try {
      const mainFile = join(dir, "main.tsx");
      const cssFile = join(dir, "theme.css");
      writeFileSync(
        mainFile,
        [
          'import "@awaken/ui/styles/components.css";',
          'import "@awaken/ui/styles/family.css";',
          'import "@awaken/ui/styles/workbench.css";',
          'import { Button } from "@awaken/ui";',
          "export const App = () => Button;",
        ].join("\n"),
        "utf8",
      );
      writeFileSync(
        cssFile,
        '[data-theme="daylight"] { --ui-color-surface: #ffffff; }\n',
        "utf8",
      );

      const before = runDoctor([dir]);
      expect(before.ok).toBe(false);
      expect(before.rootImportFiles).toEqual([mainFile]);
      const warningCodes = before.warnings.map((w: { code: string }) => w.code);
      expect(warningCodes).toContain("monolithic-css");
      expect(warningCodes).toContain("missing-data-brand");
      expect(warningCodes).toContain("custom-theme-missing-color-scheme");

      // Safe --fix migrates root imports AND strips unused workbench.css without mutating theme.css
      const fixed = fixDoctorIssues([dir]);
      expect(fixed.fixedRootImports).toBe(true);
      expect(fixed.removedUnusedStyles).toHaveLength(1);
      expect(fixed.report.ok).toBe(true);
      expect(fixed.report.rootImportFiles).toEqual([]);
      expect(fixed.report.unusedStyleImports).toEqual([]);
      expect(fixed.report.warnings.map((w: { code: string }) => w.code)).toContain("missing-provider");

      // Strict mode fails when advisories remain
      expect(runDoctor([dir], { strict: true }).ok).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("generates oklab layered brand theme CSS with WCAG AA verification and strict guard", () => {
    const result = createBrandThemeCss({
      brand: "rd-desk",
      light: {
        canvas: "#f4f1eb",
        surface: "#fffdfa",
        text: "#1c1917",
        accent: "#a8470d",
        themeAttr: "daylight",
      },
      dark: {
        canvas: "#141210",
        surface: "#1c1917",
        text: "#f5f5f4",
        accent: "#f08a4b",
      },
      strict: true,
    });

    expect(result.ok).toBe(true);
    expect(result.contrastIssues).toEqual([]);
    expect(result.css).toContain("@layer awaken.tokens {");
    expect(result.css).toContain('[data-brand="rd-desk"][data-theme="daylight"]');
    expect(result.css).toContain("color-scheme: light;");
    expect(result.css).toContain("color-scheme: dark;");
    expect(result.css).toContain("color-mix(in oklab,");
    expect(result.tokensByScheme.light?.["--ui-color-on-accent"]).toBe("#ffffff");
    expect(result.tokensByScheme.dark?.["--ui-color-on-accent"]).toBe("#111418");

    expect(() =>
      createBrandThemeCss({
        brand: "low-contrast",
        light: {
          canvas: "#ffffff",
          surface: "#ffffff",
          text: "#aaaaaa",
          accent: "#2563eb",
        },
        strict: true,
      }),
    ).toThrow(/WCAG contrast check/);
  });
});
