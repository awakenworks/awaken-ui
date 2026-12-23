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

// Physical directory DAG aligned 1-to-1 with L0-L4 architecture.
// Dependencies may only point to self or strictly lower/foundation layers.
const ALLOWED_LAYER_DEPS = {
  pure: new Set(["pure"]),
  headless: new Set(["headless", "pure"]),
  core: new Set(["core", "headless", "pure", "internal", "icons"]),
  ai: new Set(["ai", "core", "headless", "pure", "internal", "icons"]),
  glassbox: new Set(["glassbox", "core", "headless", "pure", "internal", "icons"]),
  workbench: new Set(["workbench", "core", "headless", "pure", "internal", "icons"]),
  suite: new Set(["suite", "core", "glassbox", "headless", "pure", "internal", "icons"]),
  brand: new Set(["brand", "motion", "internal"]),
  icons: new Set(["icons"]),
  i18n: new Set(["i18n", "core"]),
  motion: new Set(["motion"]),
  internal: new Set(["internal"]),
  testing: new Set(["testing", "internal"]),
};

const IMPORT_RE = /(?:import|export)\s+(?:type\s+)?[\s\S]*?from\s+["']([^"']+)["']/g;
const RUNTIME_IMPORT_RE = /(?:import|export)\s+(?!type\b)(?:[\s\S]*?)from\s+["']([^"']+)["']/g;
const SIDE_EFFECT_IMPORT_RE = /(?:^|\n)\s*import\s+["']([^"']+)["']/g;

// Files intentionally containing CJK patterns or opt-in locale presets
// (never imported by L0-L4 runtime layers).
const ZERO_CJK_EMOJI_ALLOWLIST = new Set([
  "i18n/catalog-structure.ts",
  "i18n/zh-cn.ts",
]);
const FORBIDDEN_CJK_RE = /[\u3400-\u4DBF\u4E00-\u9FFF]/u;
const FORBIDDEN_EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u23E9-\u23FA]/u;
const REGEX_PREFIX_CHARS = new Set([
  "=", "(", "[", "{", ",", ":", ";", "!", "&", "|", "?", "+", "-", "%", "*", "~", "^",
]);
const REGEX_PREFIX_KEYWORDS = new Set([
  "return", "case", "throw", "typeof", "void", "in", "of", "delete", "new", "yield", "await",
]);

function stripCommentsPreservingLines(source) {
  let out = "";
  let i = 0;
  const len = source.length;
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

    if (ch === "/" && next === "/") {
      i += 2;
      while (i < len && source[i] !== "\n") i += 1;
      continue;
    }

    if (ch === "/" && next === "*") {
      i += 2;
      while (i < len && !(source[i] === "*" && source[i + 1] === "/")) {
        if (source[i] === "\n") out += "\n";
        i += 1;
      }
      if (i < len) i += 2;
      continue;
    }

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
    const kinds = [hasCjk ? "CJK" : null, hasEmoji ? "emoji/symbol" : null]
      .filter(Boolean)
      .join(" & ");
    violations.push(
      `${displayPath}:${idx + 1}: runtime UI source must stay neutral English without hardcoded ${kinds} (use labels/UiLabelsProvider or @awaken/ui/icons)`,
    );
  }
}

function extractImportSpecifiers(content) {
  const specs = [];
  for (const match of content.matchAll(IMPORT_RE)) specs.push(match[1]);
  for (const match of content.matchAll(SIDE_EFFECT_IMPORT_RE)) specs.push(match[1]);
  return specs;
}

function extractRuntimeImportSpecifiers(content) {
  const specs = [];
  for (const match of content.matchAll(RUNTIME_IMPORT_RE)) specs.push(match[1]);
  for (const match of content.matchAll(SIDE_EFFECT_IMPORT_RE)) specs.push(match[1]);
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
      if (!nextRel.startsWith("pure/")) {
        violations.push(`${displayPath}: pure runtime graph must stay inside src/pure/ (${spec})`);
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

    const topDir = displayPath.includes("/") ? displayPath.split("/")[0] : null;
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

    // Strict L0-L4 physical directory DAG enforcement
    if (topDir && ALLOWED_LAYER_DEPS[topDir]) {
      const allowedTargets = ALLOWED_LAYER_DEPS[topDir];
      const runtimeSpecifiers = new Set(extractRuntimeImportSpecifiers(content));
      for (const spec of specifiers) {
        if ((topDir === "pure" || topDir === "headless") && spec.endsWith(".css")) {
          violations.push(`${displayPath}: ${topDir} layer must not import CSS (${spec})`);
          continue;
        }
        if (!spec.startsWith(".")) continue;
        const resolved = await resolveRelativeTsPath(path, spec);
        if (!resolved) continue;
        const targetRel = relative(root, resolved).replaceAll("\\", "/");
        const targetTop = targetRel.includes("/") ? targetRel.split("/")[0] : null;
        const isI18nLabelTypeAugmentation =
          topDir === "i18n"
          && !runtimeSpecifiers.has(spec)
          && /^(?:ai|glassbox|workbench)\/ui-labels\.ts$/.test(targetRel);
        if (targetTop && !allowedTargets.has(targetTop) && !isI18nLabelTypeAugmentation) {
          violations.push(
            `${displayPath}: layer "${topDir}" must not depend on "${targetTop}" (${spec})`,
          );
        }
      }
    }

    // Pure and headless layers must never contain JSX files
    if ((topDir === "pure" || topDir === "headless") && extname(entry.name) === ".tsx") {
      violations.push(`${displayPath}: ${topDir} layer must remain JSX-free (.ts only)`);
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
  console.log("UI dependency, token, and L0-L4 physical layer DAG boundaries are valid.");
}
