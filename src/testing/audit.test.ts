import { describe, expect, it } from "vitest";
import { runDesignSystemAudit } from "./audit.js";
import { loadAllUiDistTokens, loadContractTokens } from "./index.js";

describe("runDesignSystemAudit", () => {
  it("loads all UI dist tokens (superset of contract tokens) and passes clean audit", () => {
    const contract = loadContractTokens();
    const allUi = loadAllUiDistTokens();
    expect(allUi.size).toBeGreaterThanOrEqual(contract.size);

    const report = runDesignSystemAudit({
      contrastPairs: [{ name: "ink-on-white", fg: "#0f172a", bg: "#ffffff", minRatio: 4.5 }],
      cssFiles: [
        {
          path: "clean.css",
          content: "@keyframes fade { from { opacity: 0; } to { opacity: 1; } }\n@media (prefers-reduced-motion: reduce) { * { animation: none; } }",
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
});
