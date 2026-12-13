import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { brandMarkPalette, publicBrandMarks } from "../src/brand/marks.js";
import {
  FAMILY_PALETTES,
  FONT_STACKS,
  MOTION_TOKENS,
  resolveFamilyPalette,
} from "../src/brand/tokens.js";

const familyCss = readFileSync(
  resolve(dirname(fileURLToPath(import.meta.url)), "../src/styles/family.css"),
  "utf8",
);
const contractCss = readFileSync(
  resolve(dirname(fileURLToPath(import.meta.url)), "../src/styles/contract.css"),
  "utf8",
);

function extractLightDark(css: string, variable: string): [string, string] {
  const escaped = variable.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`${escaped}:\\s*light-dark\\(([^,]+),\\s*([^)]+)\\);`));
  if (!match) {
    throw new Error(`Missing light-dark declaration for ${variable}`);
  }
  return [match[1]!.trim(), match[2]!.trim()];
}

describe("structured Awaken brand tokens parity", () => {
  it("matches every canonical brand and scheme in family.css and marks.ts", () => {
    for (const brand of publicBrandMarks) {
      const light = resolveFamilyPalette(brand, "light");
      const dark = resolveFamilyPalette(brand, "dark");
      expect(light).toBe(FAMILY_PALETTES[brand].light);
      expect(dark).toBe(FAMILY_PALETTES[brand].dark);

      // Decision accent matches marks.ts and family.css 1:1.
      expect(light.decision).toBe(brandMarkPalette(brand, "on-light").decision);
      expect(dark.decision).toBe(brandMarkPalette(brand, "on-dark").decision);
    }

    const [decisionLight, decisionDark] = extractLightDark(familyCss, "--aw-decision");
    expect(FAMILY_PALETTES.works.light.decision).toBe(decisionLight);
    expect(FAMILY_PALETTES.works.dark.decision).toBe(decisionDark);

    const [agentsLight, agentsDark] = extractLightDark(familyCss, "--aw-agents-accent");
    expect(FAMILY_PALETTES.agents.light.accent).toBe(agentsLight);
    expect(FAMILY_PALETTES.agents.dark.accent).toBe(agentsDark);

    const [workforceLight, workforceDark] = extractLightDark(familyCss, "--aw-workforce-accent");
    expect(FAMILY_PALETTES.workforce.light.accent).toBe(workforceLight);
    expect(FAMILY_PALETTES.workforce.dark.accent).toBe(workforceDark);

    const [objectsLight, objectsDark] = extractLightDark(familyCss, "--aw-objects-accent");
    expect(FAMILY_PALETTES.objects.light.accent).toBe(objectsLight);
    expect(FAMILY_PALETTES.objects.dark.accent).toBe(objectsDark);

    for (const [key, cssVar] of [
      ["success", "--aw-success"],
      ["warning", "--aw-warning"],
      ["danger", "--aw-danger"],
      ["info", "--aw-info"],
    ] as const) {
      const [l, d] = extractLightDark(familyCss, cssVar);
      expect(FAMILY_PALETTES.agents.light[key]).toBe(l);
      expect(FAMILY_PALETTES.agents.dark[key]).toBe(d);
    }
  });

  it("matches motion tokens declared in contract.css and exposes font stacks", () => {
    expect(contractCss).toContain(`--ui-ease-detent: ${MOTION_TOKENS.easeDetent};`);
    expect(contractCss).toContain(`--ui-duration-micro: ${MOTION_TOKENS.durationMicro}ms;`);
    expect(contractCss).toContain(`--ui-duration-panel: ${MOTION_TOKENS.durationPanel}ms;`);
    expect(contractCss).toContain(`--ui-duration-reveal: ${MOTION_TOKENS.durationReveal}ms;`);
    expect(MOTION_TOKENS.easeDetentPoints).toEqual([0.22, 1, 0.36, 1]);
    expect(FONT_STACKS.mono).toContain("monospace");
    expect(FONT_STACKS.body).toContain("Noto Sans CJK SC");
  });

  it("rejects unknown brand or scheme inputs explicitly", () => {
    // @ts-expect-error boundary validation test
    expect(() => resolveFamilyPalette("unknown", "dark")).toThrow("Unknown Awaken brand palette");
    // @ts-expect-error boundary validation test
    expect(() => resolveFamilyPalette("agents", "sepia")).toThrow("Unknown color scheme");
  });
});
