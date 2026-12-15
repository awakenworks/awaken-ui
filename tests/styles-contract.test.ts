import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { extractCssCustomProperties } from "../src/testing/index.js";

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
      '@import "./components-feedback-identity.css";',
      '@import "./components-forms-data.css";',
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
      "src/styles/components-feedback-identity.css",
      "src/styles/components-chat.css",
      "src/styles/components-forms-data.css",
      "src/styles/components-layout-navigation.css",
      "src/styles/components-workbench.css",
      "src/styles/components-glassbox.css",
      "src/styles/components-diff.css",
      "src/styles/brand.css",
      "src/styles/motion.css",
      "src/styles/motion-schematics.css",
    ]) {
      expect(readFileSync(resolve(pkgRoot, rel), "utf8"), rel).toMatch(
        /@layer awaken\.components\s*\{/,
      );
    }
  });

  it("maps every --ui-color-* and motion contract token in themes/awaken.css", () => {
    const contractTokens = extractCssCustomProperties(
      readFileSync(resolve(stylesDir, "contract.css"), "utf8"),
    );
    const awakenTokens = extractCssCustomProperties(
      readFileSync(resolve(stylesDir, "themes/awaken.css"), "utf8"),
    );

    const requiredFromContract = [...contractTokens].filter(
      (token) =>
        token.startsWith("--ui-color-") ||
        token.startsWith("--ui-ease-") ||
        token.startsWith("--ui-duration-"),
    );

    const missing = requiredFromContract.filter((token) => !awakenTokens.has(token));
    expect(missing).toEqual([]);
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
});
