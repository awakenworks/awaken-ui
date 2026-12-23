#!/usr/bin/env node
/**
 * Official `@awaken/ui` subpath & deprecation codemod.
 *
 * Rewrites root imports (`import { ... } from "@awaken/ui"`) into the narrowest
 * L0-L4 subpath entrypoints (`@awaken/ui/core`, `@awaken/ui/pure`,
 * `@awaken/ui/headless`, `@awaken/ui/ai`, `@awaken/ui/glassbox`,
 * `@awaken/ui/workbench`, `@awaken/ui/suite`) and optionally upgrades safe
 * mechanical deprecations (`FieldShell` -> `Field`, `SelectFieldShell` ->
 * `SelectField`, `tone="status"` -> `tone="success"`, `tone="priority"` ->
 * `tone="warning"`).
 *
 * Usage:
 *   node scripts/codemod-subpaths.mjs <target-dir> [--write] [--dry-run] [--fix-deprecated]
 */
import { existsSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

function resolvePackageRoot() {
  if (!import.meta.url.startsWith("file:")) return process.cwd();
  const realScript = realpathSync(fileURLToPath(import.meta.url));
  return resolve(dirname(realScript), "..");
}

const pkgRoot = resolvePackageRoot();

const LAYER_ORDER = [
  "@awaken/ui/core",
  "@awaken/ui/pure",
  "@awaken/ui/headless",
  "@awaken/ui/ai",
  "@awaken/ui/glassbox",
  "@awaken/ui/workbench",
  "@awaken/ui/suite",
];

const LAYER_SOURCE_FILES = [
  ["@awaken/ui/core", "src/core/index.ts"],
  ["@awaken/ui/pure", "src/pure/index.ts"],
  ["@awaken/ui/headless", "src/headless/index.ts"],
  ["@awaken/ui/ai", "src/ai/index.ts"],
  ["@awaken/ui/glassbox", "src/glassbox/index.ts"],
  ["@awaken/ui/workbench", "src/workbench/index.ts"],
  ["@awaken/ui/suite", "src/suite/index.ts"],
];

const DEPRECATED_SYMBOL_ALIASES = new Map([
  ["FieldShell", "Field"],
  ["SelectFieldShell", "SelectField"],
]);

/** Extract every exported symbol (value or type) from a layer's barrel index.ts. */
export function extractExportedSymbols(source) {
  const symbols = new Set();
  const blockRe = /export\s+(?:type\s+)?\{([\s\S]*?)\}\s*from\s*["'][^"']+["']/g;
  for (const match of source.matchAll(blockRe)) {
    const body = match[1];
    for (const rawPart of body.split(",")) {
      const cleaned = rawPart.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "").trim();
      if (!cleaned) continue;
      const withoutType = cleaned.replace(/^type\s+/, "").trim();
      const asMatch = withoutType.match(/^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/);
      symbols.add(asMatch ? asMatch[2] : withoutType);
    }
  }
  return symbols;
}

/** Build symbol -> narrowest subpath lookup directly from @awaken/ui source barrels. */
export function buildSymbolToSubpathMap(rootDir = pkgRoot) {
  const map = new Map();
  // Priority: core -> ai/glassbox/workbench/suite -> headless -> pure
  // (Core wins for hooks/helpers re-exported by both core and headless when imported alongside UI primitives;
  // pure wins for pure-only symbols if not in core.)
  const priorityOrder = [
    ["@awaken/ui/core", "src/core/index.ts", "dist/core/index.d.ts"],
    ["@awaken/ui/ai", "src/ai/index.ts", "dist/ai/index.d.ts"],
    ["@awaken/ui/glassbox", "src/glassbox/index.ts", "dist/glassbox/index.d.ts"],
    ["@awaken/ui/workbench", "src/workbench/index.ts", "dist/workbench/index.d.ts"],
    ["@awaken/ui/suite", "src/suite/index.ts", "dist/suite/index.d.ts"],
    ["@awaken/ui/pure", "src/pure/index.ts", "dist/pure/index.d.ts"],
    ["@awaken/ui/headless", "src/headless/index.ts", "dist/headless/index.d.ts"],
  ];
  for (const [subpath, srcFile, distFile] of priorityOrder) {
    const srcAbs = resolve(rootDir, srcFile);
    const distAbs = resolve(rootDir, distFile);
    const abs = existsSync(srcAbs) ? srcAbs : distAbs;
    if (!existsSync(abs)) continue;
    const symbols = extractExportedSymbols(readFileSync(abs, "utf8"));
    for (const symbol of symbols) {
      if (!map.has(symbol)) {
        map.set(symbol, subpath);
      }
    }
  }
  if (map.size === 0) {
    throw new Error(
      `awaken-ui-codemod: failed to load exported symbol map from ${rootDir}. `
        + "Ensure @awaken/ui is built (dist/*/index.d.ts) before running the codemod.",
    );
  }
  return map;
}

const ROOT_IMPORT_RE =
  /^import\s+(type\s+)?\{([^}]*)\}\s+from\s+(["'])@awaken\/ui\3\s*;?/gm;

function parseSpecifier(raw, isBlockType) {
  const cleaned = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "").trim();
  if (!cleaned) return null;
  const isType = isBlockType || /^type\s+/.test(cleaned);
  const withoutType = cleaned.replace(/^type\s+/, "").trim();
  const asMatch = withoutType.match(/^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/);
  if (asMatch) {
    return { imported: asMatch[1], local: asMatch[2], isType };
  }
  return { imported: withoutType, local: withoutType, isType };
}

function formatImportBlock(subpath, specs, quote, hasSemi) {
  const allTypes = specs.every((s) => s.isType);
  const sorted = [...specs].sort((a, b) => a.imported.localeCompare(b.imported, "en"));
  const parts = sorted.map((s) => {
    const typePrefix = !allTypes && s.isType ? "type " : "";
    const alias = s.local !== s.imported ? ` as ${s.local}` : "";
    return `${typePrefix}${s.imported}${alias}`;
  });
  const header = allTypes ? "import type" : "import";
  const semi = hasSemi ? ";" : "";
  const singleLine = `${header} { ${parts.join(", ")} } from ${quote}${subpath}${quote}${semi}`;
  if (singleLine.length <= 100) return singleLine;
  return `${header} {\n  ${parts.join(",\n  ")},\n} from ${quote}${subpath}${quote}${semi}`;
}

/**
 * Transform one TypeScript/TSX source string, splitting `@awaken/ui` root imports
 * into narrow layered subpaths and optionally migrating safe deprecated aliases/tones.
 */
export function transformSource(source, symbolMap, options = {}) {
  const { fixDeprecated = false } = options;
  let changed = false;
  const unknownSymbols = [];
  const aliasRenames = new Map();

  let out = source.replace(ROOT_IMPORT_RE, (full, blockType, body, quote) => {
    const hasSemi = full.trimEnd().endsWith(";");
    const isBlockType = Boolean(blockType);
    const parsed = body
      .split(",")
      .map((part) => parseSpecifier(part, isBlockType))
      .filter(Boolean);

    if (parsed.length === 0) return full;

    const buckets = new Map();
    for (const item of parsed) {
      let imported = item.imported;
      let local = item.local;
      if (fixDeprecated && DEPRECATED_SYMBOL_ALIASES.has(imported)) {
        const replacement = DEPRECATED_SYMBOL_ALIASES.get(imported);
        if (local === imported) {
          aliasRenames.set(imported, replacement);
          local = replacement;
        }
        imported = replacement;
      }
      const targetSubpath = symbolMap.get(imported);
      if (!targetSubpath) {
        unknownSymbols.push(imported);
        const fallback = buckets.get("@awaken/ui") ?? [];
        fallback.push({ ...item, imported, local });
        buckets.set("@awaken/ui", fallback);
        continue;
      }
      const list = buckets.get(targetSubpath) ?? [];
      list.push({ ...item, imported, local });
      buckets.set(targetSubpath, list);
    }

    const orderedSubpaths = [
      ...LAYER_ORDER.filter((s) => buckets.has(s)),
      ...(buckets.has("@awaken/ui") ? ["@awaken/ui"] : []),
    ];

    const replacement = orderedSubpaths
      .map((subpath) => formatImportBlock(subpath, buckets.get(subpath), quote, hasSemi))
      .join("\n");

    if (replacement !== full) changed = true;
    return replacement;
  });

  if (fixDeprecated) {
    for (const [oldName, newName] of aliasRenames) {
      const idRe = new RegExp(`\\b${oldName}\\b`, "g");
      const next = out.replace(idRe, newName);
      if (next !== out) {
        out = next;
        changed = true;
      }
    }
    const toneReplaced = out
      .replace(/\btone=(["'])status\1/g, "tone=$1success$1")
      .replace(/\btone=(["'])priority\1/g, "tone=$1warning$1");
    if (toneReplaced !== out) {
      out = toneReplaced;
      changed = true;
    }
  }

  return { code: out, changed, unknownSymbols };
}

function collectSourceFiles(target) {
  const info = statSync(target);
  if (info.isFile()) return [target];
  const out = [];
  for (const entry of readdirSync(target, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".git") continue;
    const abs = join(target, entry.name);
    if (entry.isDirectory()) out.push(...collectSourceFiles(abs));
    else if ([".ts", ".tsx", ".mts", ".cts"].includes(extname(entry.name))) out.push(abs);
  }
  return out;
}

function main() {
  const args = process.argv.slice(2);
  const write = args.includes("--write");
  const check = args.includes("--check");
  const fixDeprecated = args.includes("--fix-deprecated");
  const targets = args.filter((a) => !a.startsWith("--"));

  if (targets.length === 0) {
    console.error("Usage: awaken-ui-codemod <dir-or-file> [--write] [--dry-run] [--check] [--fix-deprecated]");
    process.exitCode = 1;
    return;
  }

  const symbolMap = buildSymbolToSubpathMap();
  let scanned = 0;
  let modified = 0;
  const warnings = [];
  const offendingFiles = [];

  for (const target of targets) {
    for (const file of collectSourceFiles(resolve(target))) {
      scanned += 1;
      const source = readFileSync(file, "utf8");
      if (!source.includes("@awaken/ui")) continue;
      const result = transformSource(source, symbolMap, { fixDeprecated });
      if (result.unknownSymbols.length > 0) {
        warnings.push(`${file}: unknown symbols left on root: ${result.unknownSymbols.join(", ")}`);
      }
      if (result.changed) {
        modified += 1;
        offendingFiles.push(file);
        if (write && !check) {
          writeFileSync(file, result.code, "utf8");
        }
      }
    }
  }

  if (check) {
    if (modified > 0 || warnings.length > 0) {
      console.error(
        `awaken-ui-codemod --check failed: ${modified} file(s) still use deprecated root "@awaken/ui" imports:\n`
          + offendingFiles.map((f) => `  - ${f}`).join("\n"),
      );
      if (warnings.length > 0) console.error(warnings.join("\n"));
      process.exitCode = 1;
      return;
    }
    console.log(`awaken-ui-codemod --check passed (${scanned} file(s) scanned, 0 root imports).`);
    return;
  }

  console.log(
    `${write ? "Updated" : "Would update"} ${modified} of ${scanned} scanned file(s)`
      + `${fixDeprecated ? " (with deprecated alias/tone fixes)" : ""}.`,
  );
  if (warnings.length > 0) {
    console.warn(warnings.join("\n"));
  }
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
