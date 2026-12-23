#!/usr/bin/env node
/**
 * Unified consumer diagnostics CLI (`awaken-ui-doctor`).
 *
 * Scans a consumer source tree for:
 * 1. Deprecated root `@awaken/ui` imports (suggesting `awaken-ui-codemod --write`).
 * 2. Unused L3 layer stylesheets (`glassbox.css`, `ai.css`, `chat.css`, `workbench.css`).
 *
 * Usage:
 *   awaken-ui-doctor <src-dir> [extra-dirs...]
 */
import { readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE_EXTS = new Set([".ts", ".tsx", ".mts", ".cts"]);
const ROOT_IMPORT_RE = /\bfrom\s+["']@awaken\/ui["']/;
const LAYER_STYLE_RULES = [
  { stylesheet: "@awaken/ui/styles/glassbox.css", layerSubpath: "@awaken/ui/glassbox" },
  { stylesheet: "@awaken/ui/styles/ai.css", layerSubpath: "@awaken/ui/ai" },
  { stylesheet: "@awaken/ui/styles/chat.css", layerSubpath: "@awaken/ui/ai" },
  { stylesheet: "@awaken/ui/styles/workbench.css", layerSubpath: "@awaken/ui/workbench" },
];

function walkSourceFiles(target) {
  const info = statSync(target);
  if (info.isFile()) return SOURCE_EXTS.has(extname(target)) ? [target] : [];
  const out = [];
  for (const entry of readdirSync(target, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".git") continue;
    const abs = join(target, entry.name);
    if (entry.isDirectory()) out.push(...walkSourceFiles(abs));
    else if (SOURCE_EXTS.has(extname(entry.name))) out.push(abs);
  }
  return out.sort();
}

export function runDoctor(targets) {
  const files = [];
  const seen = new Set();
  for (const target of targets) {
    for (const abs of walkSourceFiles(resolve(target))) {
      if (seen.has(abs)) continue;
      seen.add(abs);
      files.push({ file: abs, content: readFileSync(abs, "utf8") });
    }
  }

  const rootImportFiles = files
    .filter(({ content }) => ROOT_IMPORT_RE.test(content))
    .map(({ file }) => file);

  const unusedStyleImports = [];
  if (rootImportFiles.length === 0) {
    for (const rule of LAYER_STYLE_RULES) {
      const layerUsed = files.some(
        ({ content }) =>
          content.includes(`"${rule.layerSubpath}"`) || content.includes(`'${rule.layerSubpath}'`),
      );
      if (layerUsed) continue;
      for (const { file, content } of files) {
        if (
          content.includes(`"${rule.stylesheet}"`)
          || content.includes(`'${rule.stylesheet}'`)
        ) {
          unusedStyleImports.push({
            file,
            stylesheet: rule.stylesheet,
            expectedLayer: rule.layerSubpath,
          });
        }
      }
    }
  }

  return {
    scanned: files.length,
    rootImportFiles,
    unusedStyleImports,
    ok: rootImportFiles.length === 0 && unusedStyleImports.length === 0,
  };
}

function main() {
  const targets = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
  if (targets.length === 0) {
    console.error("Usage: awaken-ui-doctor <src-dir> [extra-dirs...]");
    process.exitCode = 1;
    return;
  }

  const report = runDoctor(targets);
  if (report.ok) {
    console.log(`awaken-ui-doctor passed (${report.scanned} file(s) scanned, 0 issues).`);
    return;
  }

  if (report.rootImportFiles.length > 0) {
    console.error(
      `[root-imports] ${report.rootImportFiles.length} file(s) import deprecated root "@awaken/ui":\n`
        + report.rootImportFiles.map((f) => `  - ${f}`).join("\n")
        + `\n  Fix: pnpm exec awaken-ui-codemod ${targets.join(" ")} --write`,
    );
  }
  if (report.unusedStyleImports.length > 0) {
    console.error(
      `[unused-styles] ${report.unusedStyleImports.length} unused layer stylesheet import(s):\n`
        + report.unusedStyleImports
          .map((item) => `  - ${item.file}: imports "${item.stylesheet}" without using "${item.expectedLayer}"`)
          .join("\n"),
    );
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
