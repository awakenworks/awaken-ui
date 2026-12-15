import { access, readFile, readdir } from "node:fs/promises";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

// URL.pathname is `/C:/...` on Windows; converting it as a filesystem path
// first avoids `resolve` incorrectly producing `C:\C:\...`.
const pkgRoot = fileURLToPath(new URL("../", import.meta.url));
const root = fileURLToPath(new URL("../src/", import.meta.url));
const forbiddenImports = [
  "@tanstack/",
  "react-router",
  "/lib/api",
  "/lib/query",
  "/components/issue",
  "/components/agent",
];
const productTokens = [
  "--accent",
  "--brand-color-",
  "--bg",
  "--canvas",
  "--fg",
  "--line",
  "--r-sm",
  "--r-md",
];

// L2 domain-neutral core directories must never import L4 suite-specific modules
// or L3 visual components (pure `*-headless.js` utilities are allowed).
const L2_CORE_DIRS = new Set([
  "primitives",
  "forms",
  "layout",
  "overlays",
  "navigation",
  "data",
  "feedback",
  "surfaces",
  "identity",
]);
const L4_SUITE_MODULES = [
  "/suite/",
  "delegation-stamp",
  "personal-rule-card",
];
const L3_VISUAL_PREFIXES = [
  "../ai/",
  "../glassbox/",
  "../workbench/",
  "../chat/",
];
const VISUAL_UI_DIR_REGEX = /\.\.\/(?:primitives|forms|overlays|surfaces|layout|feedback|navigation|identity|styles)\//;
const IMPORT_RE = /(?:import|export)\s+(?:type\s+)?[\s\S]*?from\s+["']([^"']+)["']/g;

function extractImportSpecifiers(content) {
  const specs = [];
  for (const match of content.matchAll(IMPORT_RE)) {
    specs.push(match[1]);
  }
  return specs;
}

const violations = [];

async function visit(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await visit(path);
      continue;
    }
    if (extname(entry.name) === ".js") {
      violations.push(`${relative(root, path)}: compiled JavaScript must live in dist, not src`);
      continue;
    }
    if (![".ts", ".tsx", ".css"].includes(extname(entry.name))) continue;
    const content = await readFile(path, "utf8");
    const displayPath = relative(root, path).replaceAll("\\", "/");
    const isTest = /\.(?:test|spec)\.[cm]?tsx?$/.test(entry.name);
    const lineCount = content === ""
      ? 0
      : content.split(/\r?\n/).length - (content.endsWith("\n") ? 1 : 0);
    if (lineCount > 500) {
      violations.push(`${displayPath}: ${lineCount} lines exceeds the 500-line source limit`);
    }
    const isThemeAdapter = displayPath.startsWith("styles/themes/");
    for (const value of forbiddenImports) {
      if (content.includes(value)) violations.push(`${displayPath}: forbidden dependency ${value}`);
    }
    if (entry.name !== "contract.css" && !isThemeAdapter) {
      for (const token of productTokens) {
        if (content.includes(`var(${token}`)) {
          violations.push(`${displayPath}: product token ${token} bypasses the --ui-* contract`);
        }
      }
    }
    if (!displayPath.startsWith("internal/headless/") && content.includes("@base-ui/react")) {
      violations.push(`${displayPath}: Base UI imports belong under internal/headless`);
    }

    if (isTest || extname(entry.name) === ".css") continue;

    const topDir = displayPath.split("/")[0];
    const specifiers = extractImportSpecifiers(content);

    // Node/Vitest testing guardrails must never be imported by browser runtime layers.
    if (topDir !== "testing") {
      for (const spec of specifiers) {
        if (/(?:^|\/)testing(?:\/|$)/.test(spec)) {
          violations.push(`${displayPath}: browser layer must not import Node testing helper (${spec})`);
        }
      }
    }

    // Layer 1 Headless purity: headless modules must never import visual UI components or CSS.
    if (displayPath.startsWith("headless/") || entry.name.endsWith("-headless.ts")) {
      for (const spec of specifiers) {
        if (spec.endsWith(".css")) {
          violations.push(`${displayPath}: headless module must not import CSS (${spec})`);
        }
        if (VISUAL_UI_DIR_REGEX.test(spec) && !spec.endsWith("-headless.js") && !spec.includes("redact-sensitive")) {
          violations.push(`${displayPath}: headless module must not import visual UI component (${spec})`);
        }
      }
    }

    // Layer 2 Core neutrality: core primitives must never depend on L4 suite modules or L3 visual components.
    if (L2_CORE_DIRS.has(topDir) && entry.name !== "suite-switcher.tsx") {
      for (const spec of specifiers) {
        if (L4_SUITE_MODULES.some((mod) => spec.includes(mod))) {
          violations.push(`${displayPath}: L2 core primitive must not depend on L4 suite module (${spec})`);
        }
        if (
          L3_VISUAL_PREFIXES.some((prefix) => spec.startsWith(prefix))
          && !spec.endsWith("-headless.js")
        ) {
          violations.push(`${displayPath}: L2 core primitive must not depend on L3 visual pattern (${spec})`);
        }
      }
    }

    // Layer 3 Patterns must never depend on L4 suite-domain modules.
    if (["ai", "glassbox", "workbench"].includes(topDir)) {
      for (const spec of specifiers) {
        if (spec.includes("/suite/") || (topDir !== "glassbox" && (spec.includes("delegation-stamp") || spec.includes("personal-rule-card")))) {
          violations.push(`${displayPath}: L3 pattern must not depend on L4 suite module (${spec})`);
        }
      }
    }
  }
}

// Verify every declared layered subpath in package.json resolves to a real src/<layer>/index.ts entrypoint.
const pkg = JSON.parse(await readFile(join(pkgRoot, "package.json"), "utf8"));
for (const subpath of ["./headless", "./ai", "./glassbox", "./workbench", "./suite", "./testing"]) {
  if (!pkg.exports?.[subpath]) {
    violations.push(`package.json: missing layered subpath export "${subpath}"`);
    continue;
  }
  const expectedSrc = join(root, subpath.slice(2), "index.ts");
  try {
    await access(expectedSrc);
  } catch {
    violations.push(`package.json: export "${subpath}" missing source entrypoint src/${subpath.slice(2)}/index.ts`);
  }
}

await visit(root);

if (violations.length > 0) {
  console.error(violations.join("\n"));
  process.exitCode = 1;
} else {
  console.log("UI dependency, token, and L0-L4 layer boundaries are valid.");
}
