import { describe, expect, it } from "vitest";
import { runDesignSystemAudit } from "./audit.js";
import {
  checkForbiddenPatterns,
  NO_RAW_FETCH_RULE,
  NO_RAW_SET_INTERVAL_RULE,
} from "./patterns.js";

describe("checkForbiddenPatterns", () => {
  it("flags raw setInterval and raw fetch while ignoring comments and respecting include/exclude", () => {
    const issues = checkForbiddenPatterns({
      files: [
        {
          path: "src/components/Panel.tsx",
          content: [
            "// setInterval(() => {}, 1000);",
            "/* fetch('/api/ignored') */",
            "const timer = window.setInterval(poll, 5000);",
            "const res = await fetch('/api/status');",
          ].join("\n"),
        },
        {
          path: "src/api/client.ts",
          content: "export const load = () => fetch('/api/status');\n",
        },
      ],
      rules: [
        NO_RAW_SET_INTERVAL_RULE,
        {
          ...NO_RAW_FETCH_RULE,
          include: [/^src\/components\//],
        },
      ],
    });

    expect(issues).toEqual([
      {
        file: "src/components/Panel.tsx",
        ruleId: "no_raw_set_interval",
        line: 3,
        match: "window.setInterval(",
        message: NO_RAW_SET_INTERVAL_RULE.message,
      },
      {
        file: "src/components/Panel.tsx",
        ruleId: "no_raw_fetch",
        line: 4,
        match: "fetch(",
        message: NO_RAW_FETCH_RULE.message,
      },
    ]);
  });

  it("integrates with runDesignSystemAudit", () => {
    const report = runDesignSystemAudit({
      forbiddenPatterns: {
        files: [{ path: "src/components/Clock.tsx", content: "setInterval(tick, 1000);\n" }],
        rules: [NO_RAW_SET_INTERVAL_RULE],
      },
    });
    expect(report.ok).toBe(false);
    expect(report.patternIssues).toHaveLength(1);
    expect(report.issuesCount).toBe(1);
  });
});
