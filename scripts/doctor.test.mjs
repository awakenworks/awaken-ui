// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { fixDoctorIssues, runDoctor } from "./doctor.mjs";

function withTempApp(files, fn) {
  const dir = mkdtempSync(join(tmpdir(), "awaken-ui-doctor-"));
  try {
    for (const [name, content] of Object.entries(files)) {
      writeFileSync(join(dir, name), content, "utf8");
    }
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("awaken-ui-doctor redundant stylesheet rules", () => {
  it("flags and auto-fixes duplicate ai.css + chat.css and preset-console.css + core.css imports", () => {
    withTempApp(
      {
        "main.tsx": [
          'import "@awaken/ui/styles/preset-console.css";',
          'import "@awaken/ui/styles/core.css";',
          'import "@awaken/ui/styles/ai.css";',
          'import "@awaken/ui/styles/chat.css";',
          'import "@awaken/ui/styles/family.css";',
          'import "@awaken/ui/brand/family.css";',
          'import { AwakenUiProvider } from "@awaken/ui/core";',
          'import { ChatComposer } from "@awaken/ui/ai";',
          'document.documentElement.dataset.brand = "data";',
          "export const App = () => <AwakenUiProvider><ChatComposer value='' onChange={() => {}} onSubmit={() => {}} /></AwakenUiProvider>;",
        ].join("\n"),
      },
      (dir) => {
        const before = runDoctor([dir], { strict: true });
        expect(before.ok).toBe(false);
        const redundant = before.warnings.filter((w) => w.code === "redundant-stylesheet");
        expect(redundant.map((w) => w.stylesheet).sort()).toEqual([
          "@awaken/ui/brand/family.css",
          "@awaken/ui/styles/chat.css",
          "@awaken/ui/styles/core.css",
        ]);

        const fixed = fixDoctorIssues([dir]);
        expect(fixed.removedUnusedStyles).toHaveLength(3);
        const after = runDoctor([dir], { strict: true });
        expect(after.ok).toBe(true);
        expect(after.warnings).toEqual([]);
        const content = readFileSync(join(dir, "main.tsx"), "utf8");
        expect(content).toContain("@awaken/ui/styles/preset-console.css");
        expect(content).toContain("@awaken/ui/styles/ai.css");
        expect(content).toContain("@awaken/ui/styles/family.css");
        expect(content).not.toContain("@awaken/ui/styles/chat.css");
        expect(content).not.toContain("@awaken/ui/styles/core.css");
      },
    );
  });
});
