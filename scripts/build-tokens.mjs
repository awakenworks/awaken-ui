import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const pkgRoot = fileURLToPath(new URL("../", import.meta.url));
const contractJsonPath = resolve(pkgRoot, "tokens/contract.tokens.json");
const contractCssPath = resolve(pkgRoot, "src/styles/contract.css");
const familyCssPath = resolve(pkgRoot, "src/styles/family.css");
const outDir = resolve(pkgRoot, "dist/tokens");
const shouldGenerate = process.argv.includes("--generate");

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

export function renderContractCss(t) {
  const c = t.color.light;
  const d = t.color.dark;
  const [e1, e2, e3, e4] = t.motion.easeDetent.$value;
  return `@layer awaken.tokens, awaken.base, awaken.components;

/*
 * Public semantic token contract. Values are intentionally neutral development
 * fallbacks; products override them by mapping their own token vocabulary.
 * Generated from W3C DTCG single source of truth in tokens/contract.tokens.json.
 * Run \`pnpm tokens:generate\` after editing tokens/contract.tokens.json.
 */
@layer awaken.tokens {
:root {
  --ui-color-canvas: ${c.canvas.$value};
  --ui-color-surface: ${c.surface.$value};
  --ui-color-surface-muted: var(--ui-color-canvas);
  --ui-color-surface-raised: var(--ui-color-surface);
  --ui-color-border-strong: var(--ui-color-border);
  --ui-color-accent-soft: color-mix(in srgb, var(--ui-color-accent) 12%, var(--ui-color-surface));
  --ui-color-danger-soft: color-mix(in srgb, var(--ui-color-danger) 10%, var(--ui-color-surface));
  --ui-color-success-soft: color-mix(in srgb, var(--ui-color-success) 10%, var(--ui-color-surface));
  --ui-color-warning-soft: color-mix(in srgb, var(--ui-color-warning) 10%, var(--ui-color-surface));
  --ui-color-warning-text: var(--ui-color-warning);
  --ui-color-surface-hover: ${c.surfaceHover.$value};
  --ui-color-overlay: ${c.overlay.$value};
  --ui-color-text: ${c.text.$value};
  --ui-color-text-muted: ${c.textMuted.$value};
  --ui-color-border: ${c.border.$value};
  --ui-color-focus: ${c.focus.$value};
  --ui-color-accent: ${c.accent.$value};
  --ui-color-accent-hover: ${c.accentHover.$value};
  --ui-color-on-accent: ${c.onAccent.$value};
  --ui-color-danger: ${c.danger.$value};
  --ui-color-danger-hover: ${c.dangerHover.$value};
  --ui-color-on-danger: ${c.onDanger.$value};
  --ui-color-success: ${c.success.$value};
  --ui-color-warning: ${c.warning.$value};
  --ui-color-decision: ${c.decision.$value};

  --ui-font-size-xs: ${t.typography.size.xs.$value};
  --ui-font-size-sm: ${t.typography.size.sm.$value};
  --ui-font-size-control: ${t.typography.size.control.$value};
  --ui-font-size-md: ${t.typography.size.md.$value};
  --ui-font-size-lg: ${t.typography.size.lg.$value};
  --ui-font-size-xl: ${t.typography.size.xl.$value};
  --ui-font-size-2xl: ${t.typography.size["2xl"].$value};
  --ui-font-size-3xl: ${t.typography.size["3xl"].$value};
  --ui-font-weight-regular: ${t.typography.weight.regular.$value};
  --ui-font-weight-medium: ${t.typography.weight.medium.$value};
  --ui-font-weight-semibold: ${t.typography.weight.semibold.$value};
  --ui-font-weight-bold: ${t.typography.weight.bold.$value};
  --ui-line-height-tight: ${t.typography.lineHeight.tight.$value};
  --ui-line-height-normal: ${t.typography.lineHeight.normal.$value};
  --ui-line-height-relaxed: ${t.typography.lineHeight.relaxed.$value};
  --ui-font-body: ui-sans-serif, system-ui, sans-serif;
  --ui-font-mono: ui-monospace, monospace;

  --ui-space-1: ${t.space.comfortable["1"].$value};
  --ui-space-2: ${t.space.comfortable["2"].$value};
  --ui-space-3: ${t.space.comfortable["3"].$value};
  --ui-space-4: ${t.space.comfortable["4"].$value};
  --ui-space-5: ${t.space.comfortable["5"].$value};
  --ui-space-6: ${t.space.comfortable["6"].$value};
  --ui-space-8: ${t.space.comfortable["8"].$value};
  --ui-space-10: ${t.space.comfortable["10"].$value};
  --ui-space-12: ${t.space.comfortable["12"].$value};

  --ui-radius-control: ${t.radius.control.$value};
  --ui-radius-surface: ${t.radius.surface.$value};
  --ui-radius-overlay: ${t.radius.overlay.$value};

  --ui-control-height-sm: ${t.controlHeight.comfortable.sm.$value};
  --ui-control-height-md: ${t.controlHeight.comfortable.md.$value};
  --ui-control-height-lg: ${t.controlHeight.comfortable.lg.$value};

  --ui-dialog-width-sm: ${t.overlayWidth.dialog.sm.$value};
  --ui-dialog-width-md: ${t.overlayWidth.dialog.md.$value};
  --ui-dialog-width-lg: ${t.overlayWidth.dialog.lg.$value};
  --ui-drawer-width-sm: ${t.overlayWidth.drawer.sm.$value};
  --ui-drawer-width-md: ${t.overlayWidth.drawer.md.$value};
  --ui-drawer-width-lg: ${t.overlayWidth.drawer.lg.$value};

  --ui-opacity-disabled: ${t.opacity.disabled.$value};
  --ui-shadow-xs: ${t.shadow.light.xs.$value};
  --ui-shadow-surface: ${t.shadow.light.surface.$value};
  --ui-shadow-raised: ${t.shadow.light.raised.$value};
  --ui-shadow-overlay: ${t.shadow.light.overlay.$value};
  --ui-z-base: ${t.zIndex.base.$value};
  --ui-z-header: ${t.zIndex.header.$value};
  --ui-z-sticky: ${t.zIndex.sticky.$value};
  --ui-z-overlay: ${t.zIndex.overlay.$value};
  --ui-z-modal: ${t.zIndex.modal.$value};
  --ui-z-popover: ${t.zIndex.popover.$value};
  --ui-z-tooltip: ${t.zIndex.tooltip.$value};
  --ui-z-toast: ${t.zIndex.toast.$value};

  --ui-ease-detent: cubic-bezier(${e1}, ${e2}, ${e3}, ${e4});
  --ui-duration-micro: ${t.motion.durationMicro.$value};
  --ui-duration-panel: ${t.motion.durationPanel.$value};
  --ui-duration-reveal: ${t.motion.durationReveal.$value};
}

/* High-density console mode: tighter spacing and control heights without touching layout structure. */
:root[data-density="compact"],
[data-density="compact"] {
  --ui-space-1: ${t.space.compact["1"].$value};
  --ui-space-2: ${t.space.compact["2"].$value};
  --ui-space-3: ${t.space.compact["3"].$value};
  --ui-space-4: ${t.space.compact["4"].$value};
  --ui-space-5: ${t.space.compact["5"].$value};
  --ui-space-6: ${t.space.compact["6"].$value};
  --ui-space-8: ${t.space.compact["8"].$value};
  --ui-space-10: ${t.space.compact["10"].$value};
  --ui-space-12: ${t.space.compact["12"].$value};
  --ui-control-height-sm: ${t.controlHeight.compact.sm.$value};
  --ui-control-height-md: ${t.controlHeight.compact.md.$value};
  --ui-control-height-lg: ${t.controlHeight.compact.lg.$value};
}

/* Standalone dark fallback when no product theme adapter overrides --ui-color-*.
 * Same (0,1,0) specificity as :root / [data-brand] / [data-ui-theme] so later
 * theme adapters cleanly take precedence. */
[data-theme="dark"] {
  color-scheme: dark;
  --ui-color-canvas: ${d.canvas.$value};
  --ui-color-surface: ${d.surface.$value};
  --ui-color-surface-muted: ${d.surfaceMuted.$value};
  --ui-color-surface-raised: ${d.surfaceRaised.$value};
  --ui-color-surface-hover: ${d.surfaceHover.$value};
  --ui-color-overlay: ${d.overlay.$value};
  --ui-color-text: ${d.text.$value};
  --ui-color-text-muted: ${d.textMuted.$value};
  --ui-color-border: ${d.border.$value};
  --ui-color-border-strong: ${d.borderStrong.$value};
  --ui-color-focus: ${d.focus.$value};
  --ui-color-accent: ${d.accent.$value};
  --ui-color-accent-hover: ${d.accentHover.$value};
  --ui-color-accent-soft: color-mix(in srgb, var(--ui-color-accent) 18%, var(--ui-color-surface));
  --ui-color-danger-soft: color-mix(in srgb, var(--ui-color-danger) 16%, var(--ui-color-surface));
  --ui-color-success-soft: color-mix(in srgb, var(--ui-color-success) 16%, var(--ui-color-surface));
  --ui-color-warning-soft: color-mix(in srgb, var(--ui-color-warning) 16%, var(--ui-color-surface));
  --ui-color-on-accent: ${d.onAccent.$value};
  --ui-color-danger: ${d.danger.$value};
  --ui-color-danger-hover: ${d.dangerHover.$value};
  --ui-color-on-danger: ${d.onDanger.$value};
  --ui-color-success: ${d.success.$value};
  --ui-color-warning: ${d.warning.$value};
  --ui-color-warning-text: ${d.warning.$value};
  --ui-color-decision: ${d.decision.$value};
  --ui-shadow-xs: ${t.shadow.dark.xs.$value};
  --ui-shadow-surface: ${t.shadow.dark.surface.$value};
  --ui-shadow-raised: ${t.shadow.dark.raised.$value};
  --ui-shadow-overlay: ${t.shadow.dark.overlay.$value};
}
}
`;
}

const contractTokens = JSON.parse(await readFile(contractJsonPath, "utf8"));
assertValidDtcgGroup(contractTokens);

const expectedContractCss = renderContractCss(contractTokens);
if (shouldGenerate) {
  await writeFile(contractCssPath, expectedContractCss, "utf8");
  console.log("Generated src/styles/contract.css from tokens/contract.tokens.json.");
} else {
  const actualContractCss = await readFile(contractCssPath, "utf8");
  if (actualContractCss.replace(/\r\n/g, "\n") !== expectedContractCss) {
    throw new Error(
      "DTCG token drift: src/styles/contract.css is out of sync with tokens/contract.tokens.json. "
        + "Run `pnpm tokens:generate` to regenerate it.",
    );
  }
}

// Emit W3C DTCG family tokens directly from compiled dist/brand/tokens.js (single source of truth!)
const { FAMILY_PALETTES, FONT_STACKS, MOTION_TOKENS } = await import(
  new URL("../dist/brand/tokens.js", import.meta.url)
);

// Verify family.css light-dark(...) values match FAMILY_PALETTES across all brands
const familyCss = await readFile(familyCssPath, "utf8");
const brandAccentChecks = [
  ["--aw-accent", FAMILY_PALETTES.works.light.accent, FAMILY_PALETTES.works.dark.accent],
  ["--aw-agents-accent", FAMILY_PALETTES.agents.light.accent, FAMILY_PALETTES.agents.dark.accent],
  ["--aw-workforce-accent", FAMILY_PALETTES.workforce.light.accent, FAMILY_PALETTES.workforce.dark.accent],
  ["--aw-objects-accent", FAMILY_PALETTES.objects.light.accent, FAMILY_PALETTES.objects.dark.accent],
  ["--aw-data-accent", FAMILY_PALETTES.data.light.accent, FAMILY_PALETTES.data.dark.accent],
  ["--aw-field-accent", FAMILY_PALETTES.field.light.accent, FAMILY_PALETTES.field.dark.accent],
  ["--aw-success", FAMILY_PALETTES.works.light.success, FAMILY_PALETTES.works.dark.success],
  ["--aw-warning", FAMILY_PALETTES.works.light.warning, FAMILY_PALETTES.works.dark.warning],
  ["--aw-danger", FAMILY_PALETTES.works.light.danger, FAMILY_PALETTES.works.dark.danger],
  ["--aw-decision", FAMILY_PALETTES.works.light.decision, FAMILY_PALETTES.works.dark.decision],
];
for (const [cssVar, lightVal, darkVal] of brandAccentChecks) {
  const expected = `${cssVar}: light-dark(${lightVal}, ${darkVal});`;
  if (!familyCss.includes(expected)) {
    throw new Error(`Family token drift: expected "${expected}" in src/styles/family.css`);
  }
}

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

if (!shouldGenerate) {
  await mkdir(outDir, { recursive: true });
  await writeFile(resolve(outDir, "contract.tokens.json"), `${JSON.stringify(contractTokens, null, 2)}\n`, "utf8");
  await writeFile(resolve(outDir, "family.tokens.json"), `${JSON.stringify(familyDtcg, null, 2)}\n`, "utf8");
}
