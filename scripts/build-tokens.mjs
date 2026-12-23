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
  const vl = t.viz.light;
  const vd = t.viz.dark;
  const vizLightLines = Object.keys(vl)
    .map((k) => `  --ui-viz-${k}: ${vl[k].$value};\n  --ui-viz-${k}-soft: color-mix(in srgb, var(--ui-viz-${k}) 16%, transparent);`)
    .join("\n");
  const vizDarkLines = Object.keys(vd)
    .map((k) => `  --ui-viz-${k}: ${vd[k].$value};\n  --ui-viz-${k}-soft: color-mix(in srgb, var(--ui-viz-${k}) 22%, transparent);`)
    .join("\n");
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

${vizLightLines}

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
${vizDarkLines}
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

export function renderFamilyCss({ FAMILY_PALETTES, FONT_STACKS, MOTION_TOKENS }) {
  const wL = FAMILY_PALETTES.works.light;
  const wD = FAMILY_PALETTES.works.dark;
  const aL = FAMILY_PALETTES.agents.light;
  const aD = FAMILY_PALETTES.agents.dark;
  const wfL = FAMILY_PALETTES.workforce.light;
  const wfD = FAMILY_PALETTES.workforce.dark;
  const oL = FAMILY_PALETTES.objects.light;
  const oD = FAMILY_PALETTES.objects.dark;
  const dL = FAMILY_PALETTES.data.light;
  const dD = FAMILY_PALETTES.data.dark;
  const fL = FAMILY_PALETTES.field.light;
  const fD = FAMILY_PALETTES.field.dark;
  const [e1, e2, e3, e4] = MOTION_TOKENS.easeDetentPoints;
  return `@layer awaken.tokens, awaken.base, awaken.components;

/* Optional Awaken family foundation. Components still consume only --ui-*.
 * Generated from src/brand/tokens.ts (single source of truth).
 * light-dark() follows color-scheme, including the OS before script startup. */
@layer awaken.tokens {
:root,
[data-brand] {
  color-scheme: light dark;
  --aw-bg: light-dark(${wL.bg}, ${wD.bg});
  --aw-canvas: light-dark(${wL.canvas}, ${wD.canvas});
  --aw-surface: light-dark(${wL.surface}, ${wD.surface});
  --aw-raised: light-dark(#ffffff, oklch(21% 0 0));
  --aw-soft: light-dark(${wL.soft}, ${wD.soft});
  --aw-hover: light-dark(oklch(94.5% 0.005 80), oklch(25% 0 0));
  --aw-border: light-dark(${wL.border}, ${wD.border});
  --aw-border-strong: light-dark(${wL.borderStrong}, ${wD.borderStrong});
  --aw-text: light-dark(${wL.text}, ${wD.text});
  --aw-strong: light-dark(${wL.strong}, ${wD.strong});
  --aw-muted: light-dark(${wL.muted}, ${wD.muted});
  --aw-faint: light-dark(${wL.faint}, ${wD.faint});
  --aw-accent: light-dark(${wL.accent}, ${wD.accent});
  --aw-accent-hover: light-dark(${wL.accentHover}, ${wD.accentHover});
  --aw-on-accent: light-dark(${wL.onAccent}, ${wD.onAccent});
  --aw-agents-accent: light-dark(${aL.accent}, ${aD.accent});
  --aw-agents-hover: light-dark(${aL.accentHover}, ${aD.accentHover});
  --aw-workforce-accent: light-dark(${wfL.accent}, ${wfD.accent});
  --aw-workforce-hover: light-dark(${wfL.accentHover}, ${wfD.accentHover});
  --aw-objects-accent: light-dark(${oL.accent}, ${oD.accent});
  --aw-objects-hover: light-dark(${oL.accentHover}, ${oD.accentHover});
  --aw-data-accent: light-dark(${dL.accent}, ${dD.accent});
  --aw-data-hover: light-dark(${dL.accentHover}, ${dD.accentHover});
  --aw-field-accent: light-dark(${fL.accent}, ${fD.accent});
  --aw-field-hover: light-dark(${fL.accentHover}, ${fD.accentHover});
  --aw-success: light-dark(${wL.success}, ${wD.success});
  --aw-warning: light-dark(${wL.warning}, ${wD.warning});
  --aw-danger: light-dark(${wL.danger}, ${wD.danger});
  --aw-danger-hover: light-dark(${wL.dangerHover}, ${wD.dangerHover});
  --aw-on-danger: light-dark(${wL.onDanger}, ${wD.onDanger});
  --aw-info: light-dark(${wL.info}, ${wD.info});
  --aw-decision: light-dark(${wL.decision}, ${wD.decision});
  --aw-edge: light-dark(rgb(8 13 18 / 9%), rgb(255 255 255 / 9%));
  --aw-overlay: light-dark(rgb(16 18 22 / 38%), rgb(0 0 0 / 64%));
  --aw-shadow-surface: light-dark(0 1px 2px rgb(16 18 22 / 4%), none);
  --aw-shadow-overlay: light-dark(0 12px 32px rgb(16 18 22 / 14%), 0 16px 40px rgb(0 0 0 / 55%));
  --aw-font-body: ${FONT_STACKS.body};
  --aw-font-mono: ${FONT_STACKS.mono};
  --aw-radius-control: 6px;
  --aw-radius-surface: 8px;
  --aw-radius-overlay: 10px;
  --aw-control-sm: 28px;
  --aw-control-md: 34px;
  --aw-control-lg: 40px;
  --aw-ease-detent: cubic-bezier(${e1}, ${e2}, ${e3}, ${e4});
  --aw-dur-micro: ${MOTION_TOKENS.durationMicro}ms;
  --aw-dur-panel: ${MOTION_TOKENS.durationPanel}ms;
  --aw-dur-reveal: ${MOTION_TOKENS.durationReveal}ms;

  --ui-color-canvas: var(--aw-canvas);
  --ui-color-surface: var(--aw-surface);
  --ui-color-surface-muted: var(--aw-soft);
  --ui-color-surface-raised: var(--aw-raised);
  --ui-color-surface-hover: var(--aw-hover);
  --ui-color-text: var(--aw-text);
  --ui-color-text-muted: var(--aw-muted);
  --ui-color-border: var(--aw-border);
  --ui-color-border-strong: var(--aw-border-strong);
  --ui-color-overlay: var(--aw-overlay);
  --ui-color-focus: var(--aw-accent);
  --ui-color-accent: var(--aw-accent);
  --ui-color-accent-hover: var(--aw-accent-hover);
  --ui-color-accent-soft: color-mix(in oklab, var(--aw-accent) 10%, var(--aw-surface));
  --ui-color-danger-soft: color-mix(in oklab, var(--aw-danger) 10%, var(--aw-surface));
  --ui-color-success-soft: color-mix(in oklab, var(--aw-success) 10%, var(--aw-surface));
  --ui-color-warning-soft: color-mix(in oklab, var(--aw-warning) 10%, var(--aw-surface));
  --ui-color-on-accent: var(--aw-on-accent);
  --ui-color-warning: var(--aw-warning);
  --ui-color-warning-text: var(--aw-warning);
  --ui-color-danger: var(--aw-danger);
  --ui-color-danger-hover: var(--aw-danger-hover);
  --ui-color-on-danger: var(--aw-on-danger);
  --ui-color-success: var(--aw-success);
  --ui-color-decision: var(--aw-decision);
  --ui-font-body: var(--aw-font-body);
  --ui-font-mono: var(--aw-font-mono);
  --ui-radius-control: var(--aw-radius-control);
  --ui-radius-surface: var(--aw-radius-surface);
  --ui-radius-overlay: var(--aw-radius-overlay);
  --ui-control-height-sm: var(--aw-control-sm);
  --ui-control-height-md: var(--aw-control-md);
  --ui-control-height-lg: var(--aw-control-lg);
  --ui-shadow-surface: var(--aw-shadow-surface);
  --ui-shadow-overlay: var(--aw-shadow-overlay);
  --ui-ease-detent: var(--aw-ease-detent);
  --ui-duration-micro: var(--aw-dur-micro);
  --ui-duration-panel: var(--aw-dur-panel);
  --ui-duration-reveal: var(--aw-dur-reveal);
}
[data-brand="agents"] {
  --aw-bg: light-dark(${aL.bg}, ${aD.bg});
  --aw-canvas: light-dark(${aL.canvas}, ${aD.canvas});
  --aw-surface: light-dark(${aL.surface}, ${aD.surface});
  --aw-raised: light-dark(#ffffff, #18252b);
  --aw-soft: light-dark(${aL.soft}, ${aD.soft});
  --aw-hover: light-dark(#e7ecef, #22333b);
  --aw-border: light-dark(${aL.border}, ${aD.border});
  --aw-border-strong: light-dark(${aL.borderStrong}, ${aD.borderStrong});
  --aw-text: light-dark(${aL.text}, ${aD.text});
  --aw-strong: light-dark(${aL.strong}, ${aD.strong});
  --aw-muted: light-dark(${aL.muted}, ${aD.muted});
  --aw-faint: light-dark(${aL.faint}, ${aD.faint});
  --aw-accent: var(--aw-agents-accent);
  --aw-accent-hover: var(--aw-agents-hover);
  --aw-on-accent: light-dark(${aL.onAccent}, ${aD.onAccent});
}
[data-brand="workforce"] {
  --aw-accent: var(--aw-workforce-accent);
  --aw-accent-hover: var(--aw-workforce-hover);
  --aw-on-accent: light-dark(${wfL.onAccent}, ${wfD.onAccent});
}
[data-brand="objects"] {
  --aw-accent: var(--aw-objects-accent);
  --aw-accent-hover: var(--aw-objects-hover);
  --aw-on-accent: light-dark(${oL.onAccent}, ${oD.onAccent});
}
[data-brand="data"] {
  --aw-accent: var(--aw-data-accent);
  --aw-accent-hover: var(--aw-data-hover);
  --aw-on-accent: light-dark(${dL.onAccent}, ${dD.onAccent});
}
[data-brand="field"] {
  --aw-accent: var(--aw-field-accent);
  --aw-accent-hover: var(--aw-field-hover);
  --aw-on-accent: light-dark(${fL.onAccent}, ${fD.onAccent});
}
[data-theme="light"] { color-scheme: light; }
[data-theme="dark"] { color-scheme: dark; }

:root[data-density="compact"],
[data-brand][data-density="compact"],
[data-density="compact"] {
  --aw-control-sm: 24px;
  --aw-control-md: 28px;
  --aw-control-lg: 36px;
}

/* Coarse-pointer controls use the same touch target across the family. */
@media (pointer: coarse) {
  :root, [data-brand] {
    --aw-control-sm: 44px;
    --aw-control-md: 44px;
    --aw-control-lg: 48px;
  }
}
}

@layer awaken.components {
.ui-input.aw-appearance-select,
.aw-appearance-select {
  width: auto;
  max-width: 11rem;
  min-height: var(--ui-control-height-sm);
  font-family: var(--ui-font-body);
}
}
`;
}

// Emit W3C DTCG family tokens directly from compiled dist/brand/tokens.js (single source of truth!)
const { FAMILY_PALETTES, FONT_STACKS, MOTION_TOKENS } = await import(
  new URL("../dist/brand/tokens.js", import.meta.url)
);

const expectedFamilyCss = renderFamilyCss({ FAMILY_PALETTES, FONT_STACKS, MOTION_TOKENS });
if (shouldGenerate) {
  await writeFile(familyCssPath, expectedFamilyCss, "utf8");
  console.log("Generated src/styles/family.css from src/brand/tokens.ts.");
} else {
  const actualFamilyCss = await readFile(familyCssPath, "utf8");
  if (actualFamilyCss.replace(/\r\n/g, "\n") !== expectedFamilyCss) {
    throw new Error(
      "Family token drift: src/styles/family.css is out of sync with src/brand/tokens.ts. "
        + "Run `pnpm tokens:generate` to regenerate it.",
    );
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
    easeDetent: { $type: "cubicBezier", $value: [...MOTION_TOKENS.easeDetentPoints] },
    durationMicro: { $type: "duration", $value: `${MOTION_TOKENS.durationMicro}ms` },
    durationPanel: { $type: "duration", $value: `${MOTION_TOKENS.durationPanel}ms` },
    durationReveal: { $type: "duration", $value: `${MOTION_TOKENS.durationReveal}ms` },
  },
};
assertValidDtcgGroup(familyDtcg);

if (!shouldGenerate) {
  await mkdir(outDir, { recursive: true });
  await writeFile(resolve(outDir, "contract.tokens.json"), `${JSON.stringify(contractTokens, null, 2)}\n`, "utf8");
  await writeFile(resolve(outDir, "family.tokens.json"), `${JSON.stringify(familyDtcg, null, 2)}\n`, "utf8");
}
