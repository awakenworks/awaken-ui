import { access, readFile, readdir } from "node:fs/promises";
import { dirname, extname, join, relative, resolve } from "node:path";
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
const CORE_FORBIDDEN_PATTERNS = [
  /(?:^|\/)(?:ai|glassbox|workbench|chat|suite|brand|testing)(?:\/|$)/,
  /\/authoring(?:\.js)?$/,
  /\/context-panel(?:\.js)?$/,
  /\/context-return-bar(?:\.js)?$/,
  /\/keep-alive-tabs(?:\.js)?$/,
  /\/adaptive-detail-panel(?:\.js)?$/,
  /\/event-replay(?:\.js)?$/,
  /\/structured-diff(?:\.js)?$/,
  /\/suite-switcher(?:\.js)?$/,
];
const IMPORT_RE = /(?:import|export)\s+(?:type\s+)?[\s\S]*?from\s+["']([^"']+)["']/g;
const RUNTIME_IMPORT_RE = /(?:import|export)\s+(?!type\b)(?:[\s\S]*?)from\s+["']([^"']+)["']/g;
const SIDE_EFFECT_IMPORT_RE = /(?:^|\n)\s*import\s+["']([^"']+)["']/g;

// Files intentionally referencing CJK patterns (e.g., MT-artifact detection regexes).
const ZERO_CJK_EMOJI_ALLOWLIST = new Set([
  "i18n/catalog-structure.ts",
]);
const FORBIDDEN_CJK_RE = /[\u3400-\u4DBF\u4E00-\u9FFF]/u;
const FORBIDDEN_EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u23E9-\u23FA]/u;
const REGEX_PREFIX_CHARS = new Set(["=", "(", "[", "{", ",", ":", ";", "!", "&", "|", "?", "+", "-", "%", "*", "~", "^"]);
const REGEX_PREFIX_KEYWORDS = new Set(["return", "case", "throw", "typeof", "void", "in", "of", "delete", "new", "yield", "await"]);

function stripCommentsPreservingLines(source) {
  let out = "";
  let i = 0;
  const len = source.length;
  // Stack tracks `{` depth inside active `${...}` template expressions.
  const templateBraceStack = [];
  let lastNonWsChar = "";
  let lastWord = "";

  const isIdentChar = (ch) => /[A-Za-z0-9_$]/.test(ch);
  const canStartRegex = () =>
    lastNonWsChar === ""
    || REGEX_PREFIX_CHARS.has(lastNonWsChar)
    || REGEX_PREFIX_KEYWORDS.has(lastWord);

  while (i < len) {
    const ch = source[i];
    const next = source[i + 1];

    // Line comment
    if (ch === "/" && next === "/") {
      i += 2;
      while (i < len && source[i] !== "\n") i += 1;
      continue;
    }

    // Block comment (preserve newlines for exact line numbers)
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < len && !(source[i] === "*" && source[i + 1] === "/")) {
        if (source[i] === "\n") out += "\n";
        i += 1;
      }
      if (i < len) i += 2;
      continue;
    }

    // String literals ('...' or "...")
    if (ch === "'" || ch === "\"") {
      const quote = ch;
      out += ch;
      i += 1;
      while (i < len) {
        const c = source[i];
        out += c;
        i += 1;
        if (c === "\\" && i < len) {
          out += source[i];
          i += 1;
          continue;
        }
        if (c === quote) break;
      }
      lastNonWsChar = quote;
      lastWord = "";
      continue;
    }

    // Template literal (`...`)
    if (ch === "`") {
      out += ch;
      i += 1;
      while (i < len) {
        const c = source[i];
        if (c === "\\" && i + 1 < len) {
          out += c + source[i + 1];
          i += 2;
          continue;
        }
        if (c === "$" && source[i + 1] === "{") {
          out += "${";
          i += 2;
          templateBraceStack.push(0);
          lastNonWsChar = "{";
          lastWord = "";
          break;
        }
        out += c;
        i += 1;
        if (c === "`") {
          lastNonWsChar = "`";
          lastWord = "";
          break;
        }
      }
      continue;
    }

    // Resume template literal when closing `${...}`
    if (ch === "}" && templateBraceStack.length > 0) {
      const depth = templateBraceStack[templateBraceStack.length - 1];
      if (depth === 0) {
        templateBraceStack.pop();
        out += "}";
        i += 1;
        while (i < len) {
          const c = source[i];
          if (c === "\\" && i + 1 < len) {
            out += c + source[i + 1];
            i += 2;
            continue;
          }
          if (c === "$" && source[i + 1] === "{") {
            out += "${";
            i += 2;
            templateBraceStack.push(0);
            lastNonWsChar = "{";
            lastWord = "";
            break;
          }
          out += c;
          i += 1;
          if (c === "`") {
            lastNonWsChar = "`";
            lastWord = "";
            break;
          }
        }
        continue;
      }
      templateBraceStack[templateBraceStack.length - 1] = depth - 1;
    } else if (ch === "{" && templateBraceStack.length > 0) {
      templateBraceStack[templateBraceStack.length - 1] += 1;
    }

    // Regex literal
    if (ch === "/" && next !== "/" && next !== "*" && canStartRegex()) {
      out += ch;
      i += 1;
      let inClass = false;
      while (i < len) {
        const c = source[i];
        out += c;
        i += 1;
        if (c === "\\" && i < len) {
          out += source[i];
          i += 1;
          continue;
        }
        if (c === "[") inClass = true;
        else if (c === "]") inClass = false;
        else if (c === "/" && !inClass) break;
        else if (c === "\n") break;
      }
      lastNonWsChar = "/";
      lastWord = "";
      continue;
    }

    out += ch;
    if (isIdentChar(ch)) {
      lastWord = isIdentChar(source[i - 1] ?? "") ? lastWord + ch : ch;
      lastNonWsChar = ch;
    } else if (!/\s/.test(ch)) {
      lastNonWsChar = ch;
      lastWord = "";
    }
    i += 1;
  }

  return out;
}

function checkZeroCjkAndEmoji(displayPath, content) {
  if (ZERO_CJK_EMOJI_ALLOWLIST.has(displayPath)) return;
  const codeOnly = stripCommentsPreservingLines(content);
  const lines = codeOnly.split(/\r?\n/);
  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    const hasCjk = FORBIDDEN_CJK_RE.test(line);
    const hasEmoji = FORBIDDEN_EMOJI_RE.test(line);
    if (!hasCjk && !hasEmoji) continue;
    const kinds = [hasCjk ? "CJK" : null, hasEmoji ? "emoji/symbol" : null].filter(Boolean).join(" & ");
    violations.push(
      `${displayPath}:${idx + 1}: runtime UI source must stay neutral English without hardcoded ${kinds} (use labels/UiLabelsProvider or @awaken/ui/icons)`,
    );
  }
}

function extractImportSpecifiers(content) {
  const specs = [];
  for (const match of content.matchAll(IMPORT_RE)) {
    specs.push(match[1]);
  }
  return specs;
}

function extractRuntimeImportSpecifiers(content) {
  const specs = [];
  for (const match of content.matchAll(RUNTIME_IMPORT_RE)) {
    specs.push(match[1]);
  }
  for (const match of content.matchAll(SIDE_EFFECT_IMPORT_RE)) {
    specs.push(match[1]);
  }
  return specs;
}

async function resolveRelativeTsPath(fromFile, specifier) {
  if (!specifier.startsWith(".")) return null;
  const base = resolve(dirname(fromFile), specifier);
  const candidates = [];
  if (base.endsWith(".js")) {
    candidates.push(base.slice(0, -3) + ".ts", base.slice(0, -3) + ".tsx");
  } else {
    candidates.push(base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"));
  }
  for (const candidate of candidates) {
    try {
      await access(candidate);
      return candidate;
    } catch {
      // try next candidate
    }
  }
  return null;
}

async function verifyPureRuntimeGraph(entryFile) {
  const visited = new Set();
  const queue = [entryFile];
  while (queue.length > 0) {
    const current = queue.shift();
    if (visited.has(current)) continue;
    visited.add(current);
    const content = await readFile(current, "utf8");
    const displayPath = relative(root, current).replaceAll("\\", "/");
    for (const spec of extractRuntimeImportSpecifiers(content)) {
      if (
        spec === "react"
        || spec.startsWith("react/")
        || spec === "react-dom"
        || spec.startsWith("react-dom/")
        || spec.startsWith("@base-ui/react")
      ) {
        violations.push(`${displayPath}: pure runtime graph must not import ${spec}`);
        continue;
      }
      if (spec.endsWith(".css")) {
        violations.push(`${displayPath}: pure runtime graph must not import CSS (${spec})`);
        continue;
      }
      const next = await resolveRelativeTsPath(current, spec);
      if (!next) continue;
      if (next.endsWith(".tsx")) {
        violations.push(`${displayPath}: pure runtime graph must not import JSX/React module (${spec})`);
        continue;
      }
      const nextRel = relative(root, next).replaceAll("\\", "/");
      const nextTop = nextRel.split("/")[0];
      const allowedPureNonLeaf =
        nextRel.endsWith("-pure.ts")
        || nextRel.endsWith("-headless.ts")
        || nextRel === "hooks/session-drafts.ts"
        || nextRel === "data/redact-sensitive.ts";
      if (L2_CORE_DIRS.has(nextTop) && !allowedPureNonLeaf) {
        violations.push(`${displayPath}: pure runtime graph must not import visual component (${spec})`);
        continue;
      }
      queue.push(next);
    }
  }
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

    checkZeroCjkAndEmoji(displayPath, content);

    const topDir = displayPath.split("/")[0];
    const specifiers = extractImportSpecifiers(content);

    // Node/Vitest testing guardrails and Node built-ins (`node:*`) must never leak into browser runtime layers.
    if (topDir !== "testing") {
      for (const spec of specifiers) {
        if (/(?:^|\/)testing(?:\/|$)/.test(spec)) {
          violations.push(`${displayPath}: browser layer must not import Node testing helper (${spec})`);
        }
        if (spec.startsWith("node:")) {
          violations.push(`${displayPath}: browser source must not import Node built-in (${spec})`);
        }
      }
    }

    // Layer 2 explicit business-agnostic entrypoint (`src/core/index.ts`)
    if (displayPath === "core/index.ts") {
      for (const spec of specifiers) {
        if (CORE_FORBIDDEN_PATTERNS.some((pattern) => pattern.test(spec))) {
          violations.push(`${displayPath}: @awaken/ui/core must not import L3/L4/brand/testing module (${spec})`);
        }
      }
    }

    // Layer 1 Headless purity: headless modules must never import visual UI components or CSS.
    if (displayPath.startsWith("headless/") || entry.name.endsWith("-headless.ts") || entry.name.endsWith("-pure.ts")) {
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
for (const subpath of ["./core", "./pure", "./headless", "./ai", "./glassbox", "./workbench", "./suite", "./testing"]) {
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

// Verify every declared package.json export target (`import`, `types`, or string path) exists on disk after build.
for (const [subpath, target] of Object.entries(pkg.exports ?? {})) {
  const paths = typeof target === "string"
    ? [target]
    : [target?.import, target?.types].filter((value) => typeof value === "string");
  for (const relTarget of paths) {
    const absTarget = resolve(pkgRoot, relTarget);
    try {
      await access(absTarget);
    } catch {
      violations.push(`package.json: export "${subpath}" target "${relTarget}" does not exist on disk`);
    }
  }
}

await visit(root);
await verifyPureRuntimeGraph(join(root, "pure/index.ts"));

if (violations.length > 0) {
  console.error(violations.join("\n"));
  process.exitCode = 1;
} else {
  console.log("UI dependency, token, and L0-L4 layer boundaries are valid.");
}
