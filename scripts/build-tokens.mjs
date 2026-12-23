import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const pkgRoot = fileURLToPath(new URL("../", import.meta.url));
const contractJsonPath = resolve(pkgRoot, "tokens/contract.tokens.json");
const contractCssPath = resolve(pkgRoot, "src/styles/contract.css");
const outDir = resolve(pkgRoot, "dist/tokens");

function assertValidDtcgGroup(node, path = []) {
  if (typeof node !== "object" || node === null) {
    throw new Error(`Invalid DTCG node at ${path.join(".")}`);
  }
  if ("$value" in node) {
    if (typeof node.$type !== "string" || node.$type.length === 0) {
      throw new Error(`DTCG token at ${path.join(".")} is missing $type`);
    }
    return;
  }
  for (const [key, value] of Object.entries(node)) {
    if (key.startsWith("$")) continue;
    assertValidDtcgGroup(value, [...path, key]);
  }
}

const contractTokens = JSON.parse(await readFile(contractJsonPath, "utf8"));
assertValidDtcgGroup(contractTokens);

// Verify critical contract.css light & dark token parity with W3C DTCG source
const contractCss = await readFile(contractCssPath, "utf8");
const lightBlock = contractCss.match(/:root\s*\{([\s\S]*?)\}/)?.[1] ?? "";
const darkBlock = contractCss.match(/\[data-theme="dark"\]\s*\{([\s\S]*?)\}/)?.[1] ?? "";

const parityPairs = [
  ["--ui-color-canvas", contractTokens.color.light.canvas.$value, lightBlock],
  ["--ui-color-surface", contractTokens.color.light.surface.$value, lightBlock],
  ["--ui-color-text", contractTokens.color.light.text.$value, lightBlock],
  ["--ui-color-accent", contractTokens.color.light.accent.$value, lightBlock],
  ["--ui-color-danger", contractTokens.color.light.danger.$value, lightBlock],
  ["--ui-color-success", contractTokens.color.light.success.$value, lightBlock],
  ["--ui-color-warning", contractTokens.color.light.warning.$value, lightBlock],
  ["--ui-color-decision", contractTokens.color.light.decision.$value, lightBlock],
  ["--ui-color-canvas", contractTokens.color.dark.canvas.$value, darkBlock],
  ["--ui-color-surface", contractTokens.color.dark.surface.$value, darkBlock],
  ["--ui-color-text", contractTokens.color.dark.text.$value, darkBlock],
  ["--ui-color-accent", contractTokens.color.dark.accent.$value, darkBlock],
  ["--ui-color-danger", contractTokens.color.dark.danger.$value, darkBlock],
  ["--ui-color-success", contractTokens.color.dark.success.$value, darkBlock],
  ["--ui-color-warning", contractTokens.color.dark.warning.$value, darkBlock],
  ["--ui-color-decision", contractTokens.color.dark.decision.$value, darkBlock],
];

for (const [cssVar, dtcgValue, block] of parityPairs) {
  const expected = `${cssVar}: ${dtcgValue};`;
  if (!block.includes(expected)) {
    throw new Error(`DTCG token drift: expected "${expected}" in src/styles/contract.css`);
  }
}

// Emit W3C DTCG family tokens directly from compiled dist/brand/tokens.js (single source of truth!)
const { FAMILY_PALETTES, FONT_STACKS, MOTION_TOKENS } = await import(
  new URL("../dist/brand/tokens.js", import.meta.url)
);

const familyDtcg = {
  $schema: "https://design-tokens.github.io/community-group/format/",
  brand: Object.fromEntries(
    Object.entries(FAMILY_PALETTES).map(([brand, schemes]) => [
      brand,
      Object.fromEntries(
        Object.entries(schemes).map(([scheme, palette]) => [
          scheme,
          Object.fromEntries(
            Object.entries(palette).map(([k, v]) => [k, { $type: "color", $value: v }]),
          ),
        ]),
      ),
    ]),
  ),
  font: Object.fromEntries(
    Object.entries(FONT_STACKS).map(([k, v]) => [k, { $type: "fontFamily", $value: v }]),
  ),
  motion: {
    easeDetent: { $type: "cubicBezier", $value: [...MOTION_TOKENS.easeDetent] },
    durationMicro: { $type: "duration", $value: `${MOTION_TOKENS.durationMicroMs}ms` },
    durationPanel: { $type: "duration", $value: `${MOTION_TOKENS.durationPanelMs}ms` },
    durationReveal: { $type: "duration", $value: `${MOTION_TOKENS.durationRevealMs}ms` },
  },
};
assertValidDtcgGroup(familyDtcg);

await mkdir(outDir, { recursive: true });
await writeFile(resolve(outDir, "contract.tokens.json"), `${JSON.stringify(contractTokens, null, 2)}\n`, "utf8");
await writeFile(resolve(outDir, "family.tokens.json"), `${JSON.stringify(familyDtcg, null, 2)}\n`, "utf8");
