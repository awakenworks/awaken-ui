import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkContrastPairs, extractCssCustomProperties } from "../src/testing/index.js";

const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const stylesDir = resolve(pkgRoot, "src/styles");
const pkg = JSON.parse(readFileSync(resolve(pkgRoot, "package.json"), "utf8")) as {
  exports: Record<string, string | { import: string; types: string }>;
};

describe("layered CSS entrypoints and awaken theme contract", () => {
  it("backs every exported CSS subpath with a real source file (and dist file after build)", () => {
    const cssExports = Object.entries(pkg.exports).filter(
      ([, target]) => typeof target === "string" && target.endsWith(".css"),
    ) as Array<[string, string]>;

    expect(cssExports.map(([subpath]) => subpath)).toEqual(
      expect.arrayContaining([
        "./styles/core.css",
        "./styles/ai.css",
        "./styles/chat.css",
        "./styles/glassbox.css",
        "./styles/workbench.css",
        "./styles/diff.css",
        "./styles/components.css",
        "./styles/contract.css",
        "./styles/themes/awaken.css",
        "./styles.css",
      ]),
    );

    for (const [subpath, distTarget] of cssExports) {
      const srcTarget = distTarget.replace(/^\.\/dist\//, "src/");
      expect(existsSync(resolve(pkgRoot, srcTarget)), `${subpath} -> ${srcTarget}`).toBe(true);
      if (existsSync(resolve(pkgRoot, "dist"))) {
        expect(existsSync(resolve(pkgRoot, distTarget)), `${subpath} -> ${distTarget}`).toBe(true);
      }
    }
  });

  it("keeps core.css free of chat, glassbox, workbench, and diff layers", () => {
    const core = readFileSync(resolve(stylesDir, "core.css"), "utf8");
    expect(core.trim().split(/\r?\n/)).toEqual([
      "@layer awaken.tokens, awaken.base, awaken.components;",
      '@import "./icons.css";',
      '@import "./components-core.css";',
      '@import "./components-overlays.css";',
      '@import "./components-menu.css";',
      '@import "./components-feedback-identity.css";',
      '@import "./components-forms.css";',
      '@import "./components-data.css";',
      '@import "./components-combobox.css";',
      '@import "./components-pickers.css";',
      '@import "./components-layout-navigation.css";',
    ]);
    expect(core).not.toContain("components-chat.css");
    expect(core).not.toContain("components-glassbox.css");
    expect(core).not.toContain("components-workbench.css");
    expect(core).not.toContain("components-diff.css");

    expect(readFileSync(resolve(stylesDir, "chat.css"), "utf8").trim().split(/\r?\n/)).toEqual([
      "@layer awaken.tokens, awaken.base, awaken.components;",
      '@import "./components-chat.css";',
    ]);
    expect(readFileSync(resolve(stylesDir, "glassbox.css"), "utf8").trim().split(/\r?\n/)).toEqual([
      "@layer awaken.tokens, awaken.base, awaken.components;",
      '@import "./components-glassbox.css";',
    ]);
    expect(readFileSync(resolve(stylesDir, "workbench.css"), "utf8").trim().split(/\r?\n/)).toEqual([
      "@layer awaken.tokens, awaken.base, awaken.components;",
      '@import "./components-workbench.css";',
      '@import "./components-canvas.css";',
    ]);
    expect(readFileSync(resolve(stylesDir, "diff.css"), "utf8").trim().split(/\r?\n/)).toEqual([
      "@layer awaken.tokens, awaken.base, awaken.components;",
      '@import "./components-diff.css";',
    ]);
  });

  it("declares the canonical CSS @layer order on every public entrypoint and wraps bodies in their layer", () => {
    const layerOrder = "@layer awaken.tokens, awaken.base, awaken.components;";
    const entrypoints = [
      "src/styles.css",
      "src/styles/contract.css",
      "src/styles/family.css",
      "src/styles/themes/awaken.css",
      "src/styles/themes/oversight.css",
      "src/styles/core.css",
      "src/styles/components.css",
      "src/styles/ai.css",
      "src/styles/chat.css",
      "src/styles/glassbox.css",
      "src/styles/workbench.css",
      "src/styles/diff.css",
      "src/styles/brand.css",
      "src/styles/motion.css",
    ];
    for (const rel of entrypoints) {
      const content = readFileSync(resolve(pkgRoot, rel), "utf8");
      const firstLine = content.trimStart().split(/\r?\n/, 1)[0];
      expect(firstLine, `${rel} must declare canonical @layer order first`).toBe(layerOrder);
    }

    for (const rel of [
      "src/styles/contract.css",
      "src/styles/family.css",
      "src/styles/themes/awaken.css",
      "src/styles/themes/oversight.css",
    ]) {
      expect(readFileSync(resolve(pkgRoot, rel), "utf8"), rel).toMatch(/@layer awaken\.tokens\s*\{/);
    }

    expect(readFileSync(resolve(pkgRoot, "src/styles/icons.css"), "utf8")).toMatch(
      /@layer awaken\.base\s*\{/,
    );

    for (const rel of [
      "src/styles/components-core.css",
      "src/styles/components-overlays.css",
      "src/styles/components-menu.css",
      "src/styles/components-feedback-identity.css",
      "src/styles/components-chat.css",
      "src/styles/components-forms.css",
      "src/styles/components-data.css",
      "src/styles/components-combobox.css",
      "src/styles/components-pickers.css",
      "src/styles/components-layout-navigation.css",
      "src/styles/components-workbench.css",
      "src/styles/components-canvas.css",
      "src/styles/components-glassbox.css",
      "src/styles/components-diff.css",
      "src/styles/components-suite.css",
      "src/styles/brand.css",
      "src/styles/motion.css",
      "src/styles/motion-schematics.css",
    ]) {
      expect(readFileSync(resolve(pkgRoot, rel), "utf8"), rel).toMatch(
        /@layer awaken\.components\s*\{/,
      );
    }
  });

  it("maps every --ui-color-* and motion contract token in both themes/awaken.css and themes/oversight.css", () => {
    const contractTokens = extractCssCustomProperties(
      readFileSync(resolve(stylesDir, "contract.css"), "utf8"),
    );

    const requiredFromContract = [...contractTokens].filter(
      (token) =>
        token.startsWith("--ui-color-") ||
        token.startsWith("--ui-ease-") ||
        token.startsWith("--ui-duration-"),
    );

    for (const themeFile of ["themes/awaken.css", "themes/oversight.css"] as const) {
      const themeTokens = extractCssCustomProperties(
        readFileSync(resolve(stylesDir, themeFile), "utf8"),
      );
      const missing = requiredFromContract.filter((token) => !themeTokens.has(token));
      expect(missing, `${themeFile} missing contract tokens`).toEqual([]);
    }
  });

  it("uses zero physical left/right CSS properties across all src/styles/*.css", () => {
    const cssFiles = readdirSync(stylesDir)
      .filter((name) => name.endsWith(".css"))
      .map((name) => resolve(stylesDir, name));

    const physicalDeclRe =
      /(?:^|[{;\s])(?:(?:margin|padding|border|scroll-margin|scroll-padding)-(?:left|right)(?:-[\w-]+)?|border-(?:top|bottom)-(?:left|right)-radius|(?:left|right))\s*:|(?:^|[{;\s])(?:text-align|float|clear)\s*:\s*(?:left|right)\b/gim;

    const hits: string[] = [];
    for (const file of cssFiles) {
      const stripped = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      for (const match of stripped.matchAll(physicalDeclRe)) {
        hits.push(`${file.split("/").pop()}: ${match[0].trim()}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it("defines a strictly ordered semantic z-index ladder and WCAG AA light & dark fallbacks in contract.css", () => {
    const contract = readFileSync(resolve(stylesDir, "contract.css"), "utf8");
    const readNumberToken = (name: string) => {
      const match = contract.match(new RegExp(`${name}:\\s*(\\d+)\\s*;`));
      expect(match, `missing ${name} in contract.css`).not.toBeNull();
      return Number(match![1]);
    };

    const zSticky = readNumberToken("--ui-z-sticky");
    const zOverlay = readNumberToken("--ui-z-overlay");
    const zModal = readNumberToken("--ui-z-modal");
    const zPopover = readNumberToken("--ui-z-popover");
    const zTooltip = readNumberToken("--ui-z-tooltip");
    const zToast = readNumberToken("--ui-z-toast");

    expect(zSticky).toBeLessThan(zOverlay);
    expect(zOverlay).toBeLessThan(zModal);
    expect(zModal).toBeLessThan(zPopover);
    expect(zPopover).toBeLessThan(zTooltip);
    expect(zTooltip).toBeLessThan(zToast);

    const readBlock = (selectorPattern: RegExp) => {
      const match = contract.match(selectorPattern);
      expect(match, `missing block ${selectorPattern}`).not.toBeNull();
      const map = new Map<string, string>();
      for (const tokenMatch of match![1]!.matchAll(/(--ui-[\w-]+)\s*:\s*([^;]+);/g)) {
        map.set(tokenMatch[1]!, tokenMatch[2]!.trim());
      }
      return map;
    };

    const light = readBlock(/:root\s*\{([\s\S]*?)\}/);
    const dark = readBlock(/\[data-theme="dark"\]\s*\{([\s\S]*?)\}/);

    const resolveHex = (tokens: Map<string, string>, name: string): string => {
      const raw = tokens.get(name);
      expect(raw, `missing ${name}`).toBeTruthy();
      const varRef = raw!.match(/^var\((--ui-[\w-]+)\)$/);
      return varRef ? resolveHex(tokens, varRef[1]!) : raw!;
    };

    for (const [mode, tokens] of [
      ["light", light],
      ["dark", dark],
    ] as const) {
      const canvas = resolveHex(tokens, "--ui-color-canvas");
      const surface = resolveHex(tokens, "--ui-color-surface");
      const text = resolveHex(tokens, "--ui-color-text");
      const muted = resolveHex(tokens, "--ui-color-text-muted");
      const accent = resolveHex(tokens, "--ui-color-accent");
      const accentHover = resolveHex(tokens, "--ui-color-accent-hover");
      const onAccent = resolveHex(tokens, "--ui-color-on-accent");
      const danger = resolveHex(tokens, "--ui-color-danger");
      const dangerHover = resolveHex(tokens, "--ui-color-danger-hover");
      const onDanger = resolveHex(tokens, "--ui-color-on-danger");
      const success = resolveHex(tokens, "--ui-color-success");
      const warning = resolveHex(tokens, "--ui-color-warning");
      const decision = resolveHex(tokens, "--ui-color-decision");

      const issues = checkContrastPairs([
        { name: `${mode} text on canvas`, fg: text, bg: canvas, minRatio: 4.5 },
        { name: `${mode} text on surface`, fg: text, bg: surface, minRatio: 4.5 },
        { name: `${mode} muted on canvas`, fg: muted, bg: canvas, minRatio: 4.5 },
        { name: `${mode} muted on surface`, fg: muted, bg: surface, minRatio: 4.5 },
        { name: `${mode} accent on canvas`, fg: accent, bg: canvas, minRatio: 4.5 },
        { name: `${mode} accent on surface`, fg: accent, bg: surface, minRatio: 4.5 },
        { name: `${mode} danger on canvas`, fg: danger, bg: canvas, minRatio: 4.5 },
        { name: `${mode} danger on surface`, fg: danger, bg: surface, minRatio: 4.5 },
        { name: `${mode} success on canvas`, fg: success, bg: canvas, minRatio: 4.5 },
        { name: `${mode} success on surface`, fg: success, bg: surface, minRatio: 4.5 },
        { name: `${mode} warning on canvas`, fg: warning, bg: canvas, minRatio: 4.5 },
        { name: `${mode} warning on surface`, fg: warning, bg: surface, minRatio: 4.5 },
        { name: `${mode} decision on canvas`, fg: decision, bg: canvas, minRatio: 4.5 },
        { name: `${mode} decision on surface`, fg: decision, bg: surface, minRatio: 4.5 },
        { name: `${mode} on-accent on accent`, fg: onAccent, bg: accent, minRatio: 4.5 },
        { name: `${mode} on-accent on accent-hover`, fg: onAccent, bg: accentHover, minRatio: 4.5 },
        { name: `${mode} on-danger on danger`, fg: onDanger, bg: danger, minRatio: 4.5 },
        { name: `${mode} on-danger on danger-hover`, fg: onDanger, bg: dangerHover, minRatio: 4.5 },
      ]);
      expect(issues, `${mode} contract.css contrast issues`).toEqual([]);
    }
  });

  it("provides forced-colors high-contrast support for overlays and form controls", () => {
    const overlays = readFileSync(resolve(stylesDir, "components-overlays.css"), "utf8");
    const forms = `${readFileSync(resolve(stylesDir, "components-forms.css"), "utf8")}\n${readFileSync(resolve(stylesDir, "components-data.css"), "utf8")}`;
    expect(overlays).toMatch(/@media\s*\(\s*forced-colors:\s*active\s*\)/);
    expect(overlays).toContain("HighlightText");
    expect(overlays).toContain("CanvasText");
    expect(forms).toMatch(/@media\s*\(\s*forced-colors:\s*active\s*\)/);
    expect(forms).toContain("ButtonText");
    expect(forms).toContain("Highlight");
  });

  it("annotates L3/L4 root re-exports in src/index.ts with @deprecated notices", () => {
    const rootIndex = readFileSync(resolve(pkgRoot, "src/index.ts"), "utf8");
    expect(rootIndex).toContain('@deprecated Import AI chat primitives from "@awaken/ui/ai"');
    expect(rootIndex).toContain('@deprecated Import glassbox patterns from "@awaken/ui/glassbox"');
    expect(rootIndex).toContain('@deprecated Import workbench patterns from "@awaken/ui/workbench"');
    expect(rootIndex).toContain('@deprecated Import suite patterns from "@awaken/ui/suite"');
  });

  it("styles CommandPalette keycaps and focus-within inside components-overlays.css without requiring motion.css", () => {
    const overlays = readFileSync(resolve(stylesDir, "components-overlays.css"), "utf8");
    expect(overlays).toContain(".ui-command-palette .ui-kbd");
    expect(overlays).toContain(".ui-command-palette__search:focus-within");
    expect(overlays).toMatch(/\.ui-command-palette__input:focus-visible\s*\{\s*outline:\s*none\s*!important;\s*\}/);
    expect(overlays).toMatch(/\.ui-command-palette__footer\s*\{[^}]*gap:\s*var\(--ui-space-4\);/);
    expect(overlays).toContain("text-overflow: ellipsis");
  });

  it("anchors overlay Drawer footers to the bottom without stretching inline Drawers", () => {
    const overlays = readFileSync(resolve(stylesDir, "components-overlays.css"), "utf8");
    expect(overlays).toMatch(/\.ui-drawer\s*>\s*\.ui-dialog__body\s*\{\s*flex:\s*1 1 auto;\s*\}/);
    expect(overlays).toMatch(
      /\.ui-drawer\[data-presentation="inline"\]\s*>\s*\.ui-dialog__body\s*\{\s*flex:\s*0 1 auto;\s*\}/,
    );
  });

  it("keeps family surface elevation single-edged and badges borderless outside forced-colors", () => {
    const family = readFileSync(resolve(stylesDir, "family.css"), "utf8");
    const forms = `${readFileSync(resolve(stylesDir, "components-forms.css"), "utf8")}\n${readFileSync(resolve(stylesDir, "components-data.css"), "utf8")}`;
    expect(family).not.toMatch(/--aw-shadow-surface:[^;]*0 0 0 1px/);
    expect(family).toContain("--ui-color-surface-raised: var(--aw-raised);");
    expect(family).toContain("--ui-color-surface-hover: var(--aw-hover);");
    expect(forms).toMatch(/\.ui-badge,\s*\.ui-status-pill,\s*\.ui-chip\s*\{[^}]*border:\s*1px solid transparent;/);
  });

  it("bundles and minifies published CSS entrypoints via LightningCSS with zero unresolved @import", () => {
    const distStyles = resolve(pkgRoot, "dist/styles.css");
    if (!existsSync(distStyles)) return;
    const bundled = readFileSync(distStyles, "utf8");
    expect(bundled.startsWith("@layer awaken.tokens,awaken.base,awaken.components;")).toBe(true);
    expect(bundled).not.toContain("@import");
    expect(bundled).toContain(".ui-button");
    expect(bundled).toContain(".ui-ai-assist-menu");
  });
});
