#!/usr/bin/env node
/**
 * Unified consumer diagnostics & safe auto-fix CLI (`awaken-ui-doctor`).
 *
 * Error-level checks (exit non-zero):
 * 1. Deprecated root `@awaken/ui` imports (auto-fixable with `--fix`).
 * 2. Unused L3/L4 layer stylesheets (auto-fixable with `--fix`).
 *
 * Advisory diagnostics (warnings; fail CI when `--strict` is passed):
 * 3. Monolithic `@awaken/ui/styles/components.css` or `styles.css` with exact minimal replacement list.
 * 4. Missing `<AwakenUiProvider>` / `<UiLabelsProvider>` when React layers are used.
 * 5. Token bridge & theme contract issues:
 *    - `family.css` imported without any `data-brand` attribute in source/HTML.
 *    - Custom `[data-theme="..."]` (non-`light`/`dark`) paired with `family.css` without explicit `color-scheme`.
 *    - Custom `:root` `--ui-color-*` bridge missing required core semantic tokens.
 *
 * Usage:
 *   awaken-ui-doctor <src-dir> [extra-dirs...] [--fix] [--strict] [--json]
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE_EXTS = new Set([".ts", ".tsx", ".mts", ".cts"]);
const CSS_EXTS = new Set([".css"]);
const MARKUP_EXTS = new Set([".html", ".htm"]);
const ROOT_IMPORT_RE = /\bfrom\s+["']@awaken\/ui["']/;
const REACT_LAYER_RE = /["']@awaken\/ui\/(?:core|ai|glassbox|workbench|suite)["']/;
const PROVIDER_RE = /\b(?:AwakenUiProvider|UiLabelsProvider)\b/;
const FAMILY_CSS_RE = /["']@awaken\/ui\/(?:styles|brand)\/family\.css["']/;
const THEME_IMPORT_RE = /["']@awaken\/ui\/(?:styles\/(?:family|themes\/[^"']+)|brand\/family)\.css["']/;
const MONOLITHIC_CSS_RE = /["'](@awaken\/ui\/(?:styles\/components\.css|styles\.css))["']/g;
const DATA_BRAND_RE = /\bdata-brand\b|dataset\.brand\b|setAttribute\(\s*["']data-brand["']/;
const CUSTOM_DATA_THEME_BLOCK_RE = /\[data-theme\s*=\s*["']([^"']+)["']\][^{]*\{([^}]*)\}/gi;
const ROOT_BLOCK_RE = /:root\s*\{([^}]*)\}/g;

const CORE_IMPORT_SPEC_RE = /import\s*\{([^}]+)\}\s*from\s*["']@awaken\/ui\/core["']/g;
const DEPRECATED_CORE_SYMBOLS = new Set([
  "Panel",
  "PanelHeader",
  "PanelBody",
  "EditorForm",
  "DialogSurface",
  "FieldShell",
  "SelectFieldShell",
]);
const INLINE_CONFIRM_TIMEOUT_RE =
  /setTimeout\([\s\S]{0,120}?setConfirm[\s\S]{0,80}?,\s*(?:3[58]00|4000)\b/;

const REQUIRED_CORE_BRIDGE_TOKENS = [
  "--ui-color-canvas",
  "--ui-color-surface",
  "--ui-color-text",
  "--ui-color-border",
  "--ui-color-accent",
  "--ui-color-on-accent",
];

const LAYER_STYLE_RULES = [
  { stylesheet: "@awaken/ui/styles/glassbox.css", layerSubpath: "@awaken/ui/glassbox" },
  { stylesheet: "@awaken/ui/styles/ai.css", layerSubpath: "@awaken/ui/ai" },
  { stylesheet: "@awaken/ui/styles/chat.css", layerSubpath: "@awaken/ui/ai" },
  { stylesheet: "@awaken/ui/styles/workbench.css", layerSubpath: "@awaken/ui/workbench" },
  { stylesheet: "@awaken/ui/styles/suite.css", layerSubpath: "@awaken/ui/suite" },
];

/**
 * Redundant stylesheet combinations where `redundant` is byte-identical to or fully
 * bundled inside `supersededBy` (causing duplicate CSS payload in consumer bundles).
 */
const REDUNDANT_STYLE_RULES = [
  { redundant: "@awaken/ui/styles/chat.css", supersededBy: "@awaken/ui/styles/ai.css" },
  { redundant: "@awaken/ui/brand/family.css", supersededBy: "@awaken/ui/styles/family.css" },
  { redundant: "@awaken/ui/styles/contract.css", supersededBy: "@awaken/ui/styles/preset-console.css" },
  { redundant: "@awaken/ui/styles/core.css", supersededBy: "@awaken/ui/styles/preset-console.css" },
  { redundant: "@awaken/ui/styles/glassbox.css", supersededBy: "@awaken/ui/styles/preset-console.css" },
  { redundant: "@awaken/ui/styles/workbench.css", supersededBy: "@awaken/ui/styles/preset-console.css" },
  { redundant: "@awaken/ui/styles/diff.css", supersededBy: "@awaken/ui/styles/preset-console.css" },
  { redundant: "@awaken/ui/styles/suite.css", supersededBy: "@awaken/ui/styles/preset-console.css" },
];

function walkFilesByExt(target, extensions) {
  const info = statSync(target);
  if (info.isFile()) return extensions.has(extname(target)) ? [target] : [];
  const out = [];
  for (const entry of readdirSync(target, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".git") continue;
    const abs = join(target, entry.name);
    if (entry.isDirectory()) out.push(...walkFilesByExt(abs, extensions));
    else if (extensions.has(extname(entry.name))) out.push(abs);
  }
  return out.sort();
}

function collectFiles(targets, extensions) {
  const files = [];
  const seen = new Set();
  for (const target of targets) {
    for (const abs of walkFilesByExt(resolve(target), extensions)) {
      if (seen.has(abs)) continue;
      seen.add(abs);
      files.push({ file: abs, content: readFileSync(abs, "utf8") });
    }
  }
  return files;
}

function recommendMinimalStylesheets(sourceFiles) {
  const recommended = ["@awaken/ui/styles/contract.css", "@awaken/ui/styles/core.css"];
  const allCode = sourceFiles.map((f) => f.content).join("\n");
  if (/["']@awaken\/ui\/ai["']/.test(allCode)) recommended.push("@awaken/ui/styles/ai.css");
  if (/["']@awaken\/ui\/glassbox["']/.test(allCode)) recommended.push("@awaken/ui/styles/glassbox.css");
  if (/["']@awaken\/ui\/workbench["']/.test(allCode)) recommended.push("@awaken/ui/styles/workbench.css");
  if (/\bDiffView\b/.test(allCode)) recommended.push("@awaken/ui/styles/diff.css");
  if (/["']@awaken\/ui\/suite["']/.test(allCode)) recommended.push("@awaken/ui/styles/suite.css");
  return recommended;
}

function analyzeTokenBridges(sourceFiles, cssFiles, markupFiles) {
  const warnings = [];
  const allCodeAndCss = [...sourceFiles, ...cssFiles];
  const usesFamilyCss = allCodeAndCss.some(({ content }) => FAMILY_CSS_RE.test(content));
  const usesBuiltInTheme = allCodeAndCss.some(({ content }) => THEME_IMPORT_RE.test(content));

  if (usesFamilyCss) {
    const hasDataBrand = [...sourceFiles, ...markupFiles, ...cssFiles].some(({ content }) =>
      DATA_BRAND_RE.test(content),
    );
    if (!hasDataBrand) {
      warnings.push({
        code: "missing-data-brand",
        message:
          'Imports family.css without setting `data-brand` (e.g. `<html data-brand="works">`). Family tokens will fall back to default works scheme.',
      });
    }

    const customThemes = new Map();
    for (const { file, content } of cssFiles) {
      for (const match of content.matchAll(CUSTOM_DATA_THEME_BLOCK_RE)) {
        const rawName = (match[1] ?? "").trim();
        const themeName = rawName.toLowerCase();
        const blockBody = match[2] ?? "";
        if (!themeName || themeName === "light" || themeName === "dark" || themeName === "system") continue;
        const entry = customThemes.get(themeName) ?? {
          displayName: rawName,
          firstFile: file,
          hasColorScheme: false,
        };
        if (/\bcolor-scheme\s*:\s*(?:light|dark)\b/i.test(blockBody)) {
          entry.hasColorScheme = true;
        }
        customThemes.set(themeName, entry);
      }
    }
    for (const entry of customThemes.values()) {
      if (!entry.hasColorScheme) {
        warnings.push({
          code: "custom-theme-missing-color-scheme",
          file: entry.firstFile,
          message: `[data-theme="${entry.displayName}"] is used alongside family.css without an explicit \`color-scheme: light\` or \`color-scheme: dark\`. CSS \`light-dark()\` values in family.css will ignore custom theme names until \`color-scheme\` is declared.`,
        });
      }
    }
  }

  if (!usesBuiltInTheme) {
    for (const { file, content } of cssFiles) {
      const declaredInRoot = new Set();
      for (const match of content.matchAll(ROOT_BLOCK_RE)) {
        const body = match[1] ?? "";
        for (const prop of body.matchAll(/(--ui-color-[a-z0-9-]+)\s*:/gi)) {
          declaredInRoot.add(prop[1]);
        }
      }
      if (declaredInRoot.size === 0) continue;
      const missing = REQUIRED_CORE_BRIDGE_TOKENS.filter((tok) => !declaredInRoot.has(tok));
      if (missing.length > 0) {
        warnings.push({
          code: "incomplete-token-bridge",
          file,
          message: `Custom :root --ui-color-* bridge is missing core semantic tokens: ${missing.join(", ")}`,
        });
      }
    }
  }

  return warnings;
}

export function runDoctor(targets, options = {}) {
  const sourceFiles = collectFiles(targets, SOURCE_EXTS);
  const cssFiles = collectFiles(targets, CSS_EXTS);
  const markupFiles = collectFiles(targets, MARKUP_EXTS);

  const rootImportFiles = sourceFiles
    .filter(({ content }) => ROOT_IMPORT_RE.test(content))
    .map(({ file }) => file);

  const unusedStyleImports = [];
  if (rootImportFiles.length === 0) {
    for (const rule of LAYER_STYLE_RULES) {
      const layerUsed = sourceFiles.some(
        ({ content }) =>
          content.includes(`"${rule.layerSubpath}"`) || content.includes(`'${rule.layerSubpath}'`),
      );
      if (layerUsed) continue;
      for (const { file, content } of sourceFiles) {
        if (content.includes(`"${rule.stylesheet}"`) || content.includes(`'${rule.stylesheet}'`)) {
          unusedStyleImports.push({
            file,
            stylesheet: rule.stylesheet,
            expectedLayer: rule.layerSubpath,
          });
        }
      }
    }
  }

  const warnings = [];

  // Advisory 0: redundant / duplicate equivalent stylesheet imports (auto-fixable)
  const redundantStyleImports = [];
  for (const rule of REDUNDANT_STYLE_RULES) {
    const hasSuperset = sourceFiles.some(
      ({ content }) =>
        content.includes(`"${rule.supersededBy}"`) || content.includes(`'${rule.supersededBy}'`),
    );
    if (!hasSuperset) continue;
    for (const { file, content } of sourceFiles) {
      if (content.includes(`"${rule.redundant}"`) || content.includes(`'${rule.redundant}'`)) {
        redundantStyleImports.push({
          file,
          stylesheet: rule.redundant,
          supersededBy: rule.supersededBy,
        });
        warnings.push({
          code: "redundant-stylesheet",
          file,
          stylesheet: rule.redundant,
          supersededBy: rule.supersededBy,
          message: `Imports "${rule.redundant}" redundantly alongside "${rule.supersededBy}". Remove "${rule.redundant}" to avoid shipping duplicate CSS (auto-fixable with --fix).`,
        });
      }
    }
  }

  // Advisory 1: monolithic components.css / styles.css
  const recommendedStyles = recommendMinimalStylesheets(sourceFiles);
  for (const { file, content } of sourceFiles) {
    for (const match of content.matchAll(MONOLITHIC_CSS_RE)) {
      warnings.push({
        code: "monolithic-css",
        file,
        stylesheet: match[1],
        recommendedStylesheets: recommendedStyles,
        message: `Imports monolithic "${match[1]}". Replace with layered CSS: ${recommendedStyles.join(", ")}`,
      });
    }
  }

  // Advisory 2: missing AwakenUiProvider / UiLabelsProvider
  const usesReactLayers = sourceFiles.some(({ content }) => REACT_LAYER_RE.test(content));
  const hasProvider = sourceFiles.some(({ content }) => PROVIDER_RE.test(content));
  if (usesReactLayers && !hasProvider) {
    warnings.push({
      code: "missing-provider",
      message:
        'No `<AwakenUiProvider>` or `<UiLabelsProvider>` detected. Wrap your app root with `<AwakenUiProvider labels={zhCNUiLabels}>` (from `@awaken/ui/core` + `@awaken/ui/i18n/zh-CN`) for unified labels, tooltips, toasts, and confirmations.',
    });
  }

  // Advisory 3: token bridge & theme scheme contract
  warnings.push(...analyzeTokenBridges(sourceFiles, cssFiles, markupFiles));

  // Advisory 4: deprecated v1.0-removal core symbols & hand-rolled inline-confirm timers
  for (const { file, content } of sourceFiles) {
    if (/\.(?:test|spec)\.[cm]?tsx?$/.test(file)) continue;
    for (const match of content.matchAll(CORE_IMPORT_SPEC_RE)) {
      const syms = (match[1] ?? "")
        .split(",")
        .map((s) => s.trim().split(/\s+as\s+/)[0]?.trim())
        .filter(Boolean);
      const deprecated = syms.filter((s) => DEPRECATED_CORE_SYMBOLS.has(s));
      if (deprecated.length > 0) {
        warnings.push({
          code: "deprecated-core-symbol",
          file,
          message: `Imports deprecated @awaken/ui/core symbol(s) scheduled for 1.0 removal: ${deprecated.join(", ")}. Migrate to Card, FormDrawer, Dialog, Field, or SelectField.`,
        });
      }
    }
    if (INLINE_CONFIRM_TIMEOUT_RE.test(content)) {
      warnings.push({
        code: "hand-rolled-inline-confirm",
        file,
        message:
          "Detected hand-rolled 3.5s/4s inline confirmation setTimeout. Use `InlineConfirmButton` from `@awaken/ui/glassbox` instead.",
      });
    }
  }

  const strict = Boolean(options.strict);
  const hasErrors = rootImportFiles.length > 0 || unusedStyleImports.length > 0;
  const ok = strict ? !hasErrors && warnings.length === 0 : !hasErrors;

  return {
    scanned: sourceFiles.length,
    scannedCss: cssFiles.length,
    rootImportFiles,
    unusedStyleImports,
    redundantStyleImports,
    warnings,
    ok,
  };
}

export function fixDoctorIssues(targets) {
  const before = runDoctor(targets);
  let fixedRootImports = false;
  const removedUnusedStyles = [];

  if (before.rootImportFiles.length > 0) {
    const scriptDir = dirname(realpathSync(fileURLToPath(import.meta.url)));
    const codemodPath = join(scriptDir, "codemod-subpaths.mjs");
    execFileSync(process.execPath, [codemodPath, ...targets, "--write"], { stdio: "inherit" });
    fixedRootImports = true;
  }

  const afterCodemod = runDoctor(targets);
  const removableStyles = [
    ...afterCodemod.unusedStyleImports,
    ...(afterCodemod.redundantStyleImports ?? []),
  ];
  if (removableStyles.length > 0) {
    const byFile = new Map();
    for (const item of removableStyles) {
      const list = byFile.get(item.file) ?? [];
      list.push(item.stylesheet);
      byFile.set(item.file, list);
    }
    for (const [file, stylesheets] of byFile.entries()) {
      const original = readFileSync(file, "utf8");
      const lines = original.split("\n");
      const filtered = lines.filter((line) => {
        const trimmed = line.trim();
        for (const sheet of stylesheets) {
          if (trimmed === `import "${sheet}";` || trimmed === `import '${sheet}';`
            || trimmed === `import "${sheet}"` || trimmed === `import '${sheet}'`) {
            removedUnusedStyles.push({ file, stylesheet: sheet });
            return false;
          }
        }
        return true;
      });
      const updated = filtered.join("\n");
      if (updated !== original) {
        writeFileSync(file, updated, "utf8");
      }
    }
  }

  return {
    fixedRootImports,
    removedUnusedStyles,
    report: runDoctor(targets),
  };
}

function main() {
  const argv = process.argv.slice(2);
  const fix = argv.includes("--fix");
  const strict = argv.includes("--strict");
  const json = argv.includes("--json");
  const targets = argv.filter((arg) => !arg.startsWith("--"));
  if (targets.length === 0) {
    console.error("Usage: awaken-ui-doctor <src-dir> [extra-dirs...] [--fix] [--strict] [--json]");
    process.exitCode = 1;
    return;
  }

  const fixResult = fix ? fixDoctorIssues(targets) : null;
  const report = fixResult ? runDoctor(targets, { strict }) : runDoctor(targets, { strict });

  if (json) {
    console.log(JSON.stringify({ ...report, ...(fixResult ? { fixResult: { fixedRootImports: fixResult.fixedRootImports, removedUnusedStyles: fixResult.removedUnusedStyles } } : {}) }, null, 2));
    if (!report.ok) process.exitCode = 1;
    return;
  }

  if (fixResult && (fixResult.fixedRootImports || fixResult.removedUnusedStyles.length > 0)) {
    console.log(
      `awaken-ui-doctor --fix applied: rootImports=${fixResult.fixedRootImports ? "migrated" : "none"}, removedUnusedStyles=${fixResult.removedUnusedStyles.length}`,
    );
  }

  if (report.rootImportFiles.length > 0) {
    console.error(
      `[root-imports] ${report.rootImportFiles.length} file(s) import deprecated root "@awaken/ui":\n`
        + report.rootImportFiles.map((f) => `  - ${f}`).join("\n")
        + `\n  Fix: pnpm exec awaken-ui-doctor ${targets.join(" ")} --fix`,
    );
  }
  if (report.unusedStyleImports.length > 0) {
    console.error(
      `[unused-styles] ${report.unusedStyleImports.length} unused layer stylesheet import(s):\n`
        + report.unusedStyleImports
          .map((item) => `  - ${item.file}: imports "${item.stylesheet}" without using "${item.expectedLayer}"`)
          .join("\n")
        + `\n  Fix: pnpm exec awaken-ui-doctor ${targets.join(" ")} --fix`,
    );
  }
  if (report.warnings.length > 0) {
    const out = strict ? console.error : console.warn;
    out(
      `[advisories] ${report.warnings.length} recommendation(s):\n`
        + report.warnings
          .map((w) => `  - [${w.code}]${w.file ? ` ${w.file}:` : ""} ${w.message}`)
          .join("\n"),
    );
  }

  if (report.ok) {
    console.log(`awaken-ui-doctor passed (${report.scanned} file(s) scanned, 0 blocking issues).`);
    return;
  }
  process.exitCode = 1;
}

function isDirectCliInvocation() {
  if (!process.argv[1] || !import.meta.url.startsWith("file:")) return false;
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(resolve(process.argv[1]));
  } catch {
    return false;
  }
}

if (isDirectCliInvocation()) {
  main();
}
