import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runDesignSystemAudit } from "./audit.js";
import { loadAllUiDistTokens, loadContractTokens } from "./index.js";

describe("runDesignSystemAudit", () => {
  it("loads all UI dist tokens (superset of contract tokens) and passes clean audit including cross-file reduced-motion guard", () => {
    const contract = loadContractTokens();
    const allUi = loadAllUiDistTokens();
    expect(allUi.size).toBeGreaterThanOrEqual(contract.size);

    const report = runDesignSystemAudit({
      contrastPairs: [{ name: "ink-on-white", fg: "#0f172a", bg: "#ffffff", minRatio: 4.5 }],
      cssFiles: [
        {
          path: "animations.css",
          content: "@keyframes fade { from { opacity: 0; } to { opacity: 1; } }",
        },
        {
          path: "reduced-motion.css",
          content: "@media (prefers-reduced-motion: reduce) { * { animation: none; } }",
        },
      ],
      tokenUsage: {
        files: [{ path: "card.css", content: ".x { color: var(--ui-color-text); }" }],
      },
      fileLineLimits: {
        files: [{ path: "small.ts", content: "export const ok = true;\n" }],
        maxLines: 50,
      },
    });
    expect(report.ok).toBe(true);
    expect(report.issuesCount).toBe(0);
    expect(report.unusedStyleImports).toEqual([]);
  });

  it("flags reduced-motion and contrast issues in a single structured report", () => {
    const report = runDesignSystemAudit({
      contrastPairs: [{ name: "low-contrast", fg: "#cccccc", bg: "#ffffff", minRatio: 4.5 }],
      cssFiles: [{ path: "no-guard.css", content: ".spin { animation: spin 1s linear infinite; }" }],
    });
    expect(report.ok).toBe(false);
    expect(report.contrastIssues).toHaveLength(1);
    expect(report.reducedMotionIssues).toHaveLength(1);
    expect(report.issuesCount).toBe(2);
  });

  it("flags unused L3 layer stylesheets when srcDir uses narrow subpaths", () => {
    const dir = mkdtempSync(join(tmpdir(), "awaken-ui-audit-"));
    try {
      writeFileSync(
        join(dir, "main.tsx"),
        'import "@awaken/ui/styles/core.css";\nimport "@awaken/ui/styles/glassbox.css";\nimport { Button } from "@awaken/ui/core";\nexport const x = Button;\n',
      );
      const report = runDesignSystemAudit({ srcDir: dir });
      expect(report.ok).toBe(false);
      expect(report.unusedStyleImports).toHaveLength(1);
      expect(report.unusedStyleImports[0]?.stylesheet).toBe("@awaken/ui/styles/glassbox.css");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("enforces strict design-token governance rules for raw color functions, magic z-index, and global token mutation", () => {
    const clean = runDesignSystemAudit({
      tokenUsage: {
        files: [
          {
            path: "clean.css",
            content:
              ":root[data-density=\"compact\"] { --ui-space-2: 0.375rem; }\n"
              + ".banner { background: color-mix(in oklab, var(--ui-color-success) 10%, transparent); z-index: var(--ui-z-header); }\n"
              + ".badge { z-index: 1; }\n",
          },
        ],
        disallowRawColorFunctions: true,
        disallowRawZIndex: true,
        disallowGlobalTokenMutation: true,
      },
    });
    expect(clean.ok).toBe(true);
    expect(clean.tokenIssues).toEqual([]);

    const dirty = runDesignSystemAudit({
      tokenUsage: {
        files: [
          {
            path: "dirty.css",
            content:
              ".hero { box-shadow: 0 8px 24px rgb(32 41 64 / 5%); z-index: 100; }\n"
              + ".table-wrap { --ui-space-2: 0.75rem; }\n",
          },
          {
            path: "DirtyCard.tsx",
            content:
              'export const DirtyCard = () => <div style={{ background: "rgba(254, 242, 242, 0.7)" }} />;\n',
          },
        ],
        disallowRawHexInExtensions: [".css", ".ts", ".tsx"],
        disallowRawColorFunctions: true,
        disallowRawZIndex: true,
        disallowGlobalTokenMutation: true,
      },
    });
    expect(dirty.ok).toBe(false);
    expect(dirty.tokenIssues.map((i) => `${i.file}:${i.kind}`).sort()).toEqual([
      "DirtyCard.tsx:raw_color_fn",
      "dirty.css:global_token_mutation",
      "dirty.css:raw_color_fn",
      "dirty.css:raw_z_index",
    ]);
  });
});
