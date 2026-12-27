import { readFileSync } from "node:fs";
import { extname } from "node:path";

export type SourceFileInput =
  | string
  | Readonly<{
      path: string;
      content: string;
    }>;

export type TokenUsageOptions = Readonly<{
  files: readonly SourceFileInput[];
  definedTokens: ReadonlySet<string> | readonly string[];
  allowedPrefixes?: readonly string[];
  disallowRawHexInExtensions?: readonly string[];
  allowedRawColorFiles?: readonly (string | RegExp)[];
  /** Flag raw CSS color functions (`rgb()`, `rgba()`, `hsl()`, `oklch()`, etc.) outside `allowedRawColorFiles`. */
  disallowRawColorFunctions?: boolean | undefined;
  /** Flag magic numeric `z-index` values (`|n| > 1`) in CSS instead of `var(--ui-z-*)`. */
  disallowRawZIndex?: boolean | undefined;
  /** Flag magic numeric inline `zIndex: <n>` (`|n| > 1`) values in JS/TS/TSX files with these extensions (e.g. `[".tsx", ".ts"]`). */
  disallowRawZIndexInExtensions?: readonly string[] | undefined;
  /** Flag mutating global scale tokens (`--ui-space-*`, `--ui-font-*`, `--ui-radius-*`, `--ui-z-*`, `--ui-duration-*`, `--ui-ease-*`) inside component selectors. */
  disallowGlobalTokenMutation?: boolean | undefined;
}>;

export type TokenUsageIssue = Readonly<{
  file: string;
  kind:
    | "undefined_token"
    | "raw_hex"
    | "raw_color_fn"
    | "raw_z_index"
    | "global_token_mutation";
  value: string;
  line: number;
}>;

export type ReducedMotionOptions = Readonly<{
  cssFiles: readonly SourceFileInput[];
}>;

export type ReducedMotionIssue = Readonly<{
  file: string;
  reason: "missing_reduced_motion_guard";
  triggers: readonly ("@keyframes" | "animation:")[];
}>;

export type FileLineLimitOptions = Readonly<{
  files: readonly SourceFileInput[];
  maxLines: number;
  exemptions?: Readonly<Record<string, number>>;
}>;

export type FileLineLimitIssue = Readonly<{
  file: string;
  kind: "exceeds_limit" | "exceeds_exemption" | "stale_exemption";
  lines: number;
  limit: number;
}>;

const CUSTOM_PROP_DECL_RE = /(--[A-Za-z0-9_-]+)\s*:/g;
const VAR_REF_RE = /var\(\s*(--[A-Za-z0-9_-]+)/g;
const RAW_HEX_RE =
  /(?:^|[\s:(,"'])(#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8}))(?![A-Za-z0-9_-])/g;
const RAW_COLOR_FN_RE = /\b(?:rgba?|hsla?|oklch|oklab|hwb|lab|lch)\s*\([^)]*\)/gi;
const RAW_Z_INDEX_RE = /\bz-index\s*:\s*(-?\d+)\b/gi;
const RAW_TSX_Z_INDEX_RE = /\bzIndex\s*:\s*(-?\d+)\b/g;
const GLOBAL_SCALE_TOKEN_DECL_RE = /(--ui-(?:space|font|radius|z|duration|ease)-[A-Za-z0-9_-]+)\s*:/g;
const THEME_ROOT_SELECTOR_RE = /(?::root|\[data-(?:theme|brand|density|ui-theme)\b)/;
const REDUCED_MOTION_MEDIA_RE = /@media[^{]*prefers-reduced-motion\s*:\s*reduce/i;
const KEYFRAMES_RE = /@keyframes\b/i;
const ANIMATION_PROP_RE = /\banimation(?:-name)?\s*:\s*(?!(?:none|initial|inherit|unset)\b)\S/i;

function resolveSourceFile(input: SourceFileInput): { path: string; content: string } {
  if (typeof input === "string") {
    return { path: input, content: readFileSync(input, "utf8") };
  }
  return { path: input.path, content: input.content };
}

/**
 * Strip comments while preserving newlines so line numbers remain exact.
 * Handles `/* ... *\/` everywhere and `// ...` outside string literals when
 * `stripLineComments` is enabled.
 */
function stripCommentsPreservingLines(source: string, stripLineComments: boolean): string {
  let out = "";
  let i = 0;
  const len = source.length;
  let quote: string | null = null;

  while (i < len) {
    const ch = source[i]!;
    const next = source[i + 1];

    if (quote) {
      out += ch;
      if (ch === "\\" && i + 1 < len) {
        out += source[i + 1]!;
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }

    if (ch === "/" && next === "*") {
      out += "  ";
      i += 2;
      while (i < len) {
        if (source[i] === "*" && source[i + 1] === "/") {
          out += "  ";
          i += 2;
          break;
        }
        out += source[i] === "\n" ? "\n" : " ";
        i += 1;
      }
      continue;
    }

    if (stripLineComments && ch === "/" && next === "/") {
      out += "  ";
      i += 2;
      while (i < len && source[i] !== "\n") {
        out += " ";
        i += 1;
      }
      continue;
    }

    if (ch === '"' || ch === "'" || (stripLineComments && ch === "`")) {
      quote = ch;
    }

    out += ch;
    i += 1;
  }

  return out;
}

function lineNumberAt(source: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i += 1) {
    if (source.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function normalizePath(filePath: string): string {
  return filePath.replaceAll("\\", "/");
}

const URL_FUNC_PREFIX_RE = /(?:^|[^\w-])url\(\s*['"]?$/i;
const URL_ATTR_PREFIX_RE =
  /(?:^|[^\w-])(?:(?:xlink:)?href|xlinkHref|src|action|formAction|useMap)\s*(?:=\s*\{?\s*['"`]|:\s*['"`])$/i;

function isUrlFragmentContext(source: string, hashOffset: number): boolean {
  const before = source.slice(Math.max(0, hashOffset - 64), hashOffset);
  return URL_FUNC_PREFIX_RE.test(before) || URL_ATTR_PREFIX_RE.test(before);
}

function isCssSelectorContext(source: string, hashOffset: number, hexLength: number): boolean {
  let i = hashOffset + hexLength;
  const len = source.length;
  let quote: string | null = null;

  while (i < len) {
    const ch = source[i]!;
    if (quote) {
      if (ch === "\\" && i + 1 < len) {
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      i += 1;
      continue;
    }
    if (ch === "{") return true;
    if (ch === ";" || ch === "}") return false;
    i += 1;
  }

  const nextChar = source[hashOffset + hexLength];
  if (nextChar === ":" || nextChar === "." || nextChar === "[") {
    const lineStart = source.lastIndexOf("\n", hashOffset - 1) + 1;
    const beforeOnLine = source.slice(lineStart, hashOffset);
    if (!beforeOnLine.includes(":")) return true;
  }
  return false;
}

function matchesRawColorAllowlist(
  filePath: string,
  allowlist: readonly (string | RegExp)[] | undefined,
): boolean {
  if (!allowlist || allowlist.length === 0) return false;
  const normalized = normalizePath(filePath);
  return allowlist.some((matcher) =>
    typeof matcher === "string"
      ? normalized === normalizePath(matcher) || normalized.endsWith(normalizePath(matcher))
      : matcher.test(normalized),
  );
}

/** Extract all declared `--custom-property:` names from a CSS stylesheet. */
export function extractCssCustomProperties(css: string): Set<string> {
  const stripped = stripCommentsPreservingLines(css, false);
  const declared = new Set<string>();
  for (const match of stripped.matchAll(CUSTOM_PROP_DECL_RE)) {
    if (match[1]) declared.add(match[1]);
  }
  return declared;
}

/** Extract all `var(--custom-property)` references from CSS or TS/JS source, ignoring comments. */
export function extractVarReferences(source: string): string[] {
  const stripped = stripCommentsPreservingLines(source, true);
  const refs: string[] = [];
  for (const match of stripped.matchAll(VAR_REF_RE)) {
    if (match[1]) refs.push(match[1]);
  }
  return refs;
}

/**
 * Audit `var(--*)` token usage and optional hardcoded hex colors across a set
 * of source files.
 */
export function checkTokenUsage(options: TokenUsageOptions): readonly TokenUsageIssue[] {
  const defined =
    options.definedTokens instanceof Set
      ? options.definedTokens
      : new Set(options.definedTokens);
  const allowedPrefixes = options.allowedPrefixes ?? [];
  const hexExtensions = new Set(
    (options.disallowRawHexInExtensions ?? []).map((ext) =>
      ext.startsWith(".") ? ext.toLowerCase() : `.${ext.toLowerCase()}`,
    ),
  );
  const zIndexExtensions = new Set(
    (options.disallowRawZIndexInExtensions ?? []).map((ext) =>
      ext.startsWith(".") ? ext.toLowerCase() : `.${ext.toLowerCase()}`,
    ),
  );
  const issues: TokenUsageIssue[] = [];

  for (const entry of options.files) {
    const { path, content } = resolveSourceFile(entry);
    const ext = extname(path).toLowerCase();
    const isCss = ext === ".css";
    const stripped = stripCommentsPreservingLines(content, !isCss);

    for (const match of stripped.matchAll(VAR_REF_RE)) {
      const token = match[1]!;
      const allowed =
        defined.has(token) ||
        allowedPrefixes.some((prefix) => token.startsWith(prefix));
      if (!allowed) {
        issues.push({
          file: path,
          kind: "undefined_token",
          value: token,
          line: lineNumberAt(stripped, match.index ?? 0),
        });
      }
    }

    if (
      hexExtensions.has(ext) &&
      !matchesRawColorAllowlist(path, options.allowedRawColorFiles)
    ) {
      for (const match of stripped.matchAll(RAW_HEX_RE)) {
        const hex = match[1]!;
        const offset = (match.index ?? 0) + match[0].indexOf(hex);
        if (isUrlFragmentContext(stripped, offset)) continue;
        if (isCss && isCssSelectorContext(stripped, offset, hex.length)) continue;
        issues.push({
          file: path,
          kind: "raw_hex",
          value: hex,
          line: lineNumberAt(stripped, offset),
        });
      }
    }

    if (
      options.disallowRawColorFunctions &&
      (isCss || hexExtensions.has(ext)) &&
      !matchesRawColorAllowlist(path, options.allowedRawColorFiles)
    ) {
      for (const match of stripped.matchAll(RAW_COLOR_FN_RE)) {
        issues.push({
          file: path,
          kind: "raw_color_fn",
          value: match[0],
          line: lineNumberAt(stripped, match.index ?? 0),
        });
      }
    }

    if (options.disallowRawZIndex && isCss) {
      for (const match of stripped.matchAll(RAW_Z_INDEX_RE)) {
        const numeric = Number.parseInt(match[1]!, 10);
        if (Math.abs(numeric) <= 1) continue;
        issues.push({
          file: path,
          kind: "raw_z_index",
          value: match[0],
          line: lineNumberAt(stripped, match.index ?? 0),
        });
      }
    }

    if (zIndexExtensions.has(ext) && !isCss) {
      for (const match of stripped.matchAll(RAW_TSX_Z_INDEX_RE)) {
        const numeric = Number.parseInt(match[1]!, 10);
        if (Math.abs(numeric) <= 1) continue;
        issues.push({
          file: path,
          kind: "raw_z_index",
          value: match[0],
          line: lineNumberAt(stripped, match.index ?? 0),
        });
      }
    }

    if (options.disallowGlobalTokenMutation && isCss) {
      for (const match of stripped.matchAll(GLOBAL_SCALE_TOKEN_DECL_RE)) {
        const idx = match.index ?? 0;
        const braceStart = stripped.lastIndexOf("{", idx);
        if (braceStart < 0) continue;
        const prevEnd = Math.max(
          stripped.lastIndexOf("}", braceStart),
          stripped.lastIndexOf(";", braceStart),
        );
        const selector = stripped.slice(prevEnd + 1, braceStart).trim();
        if (THEME_ROOT_SELECTOR_RE.test(selector)) continue;
        issues.push({
          file: path,
          kind: "global_token_mutation",
          value: match[1]!,
          line: lineNumberAt(stripped, idx),
        });
      }
    }
  }

  return issues;
}

/**
 * Audit a stylesheet set to ensure that any `@keyframes` or `animation:` usage
 * is paired with at least one `@media (prefers-reduced-motion: reduce)` rule
 * across the stylesheet set.
 */
export function checkReducedMotion(
  options: ReducedMotionOptions,
): readonly ReducedMotionIssue[] {
  const resolved = options.cssFiles.map((entry) => {
    const { path, content } = resolveSourceFile(entry);
    return { path, stripped: stripCommentsPreservingLines(content, false) };
  });

  const hasGuard = resolved.some((file) =>
    REDUCED_MOTION_MEDIA_RE.test(file.stripped),
  );
  if (hasGuard) return [];

  const issues: ReducedMotionIssue[] = [];
  for (const file of resolved) {
    const triggers: ("@keyframes" | "animation:")[] = [];
    if (KEYFRAMES_RE.test(file.stripped)) triggers.push("@keyframes");
    if (ANIMATION_PROP_RE.test(file.stripped)) triggers.push("animation:");
    if (triggers.length > 0) {
      issues.push({
        file: file.path,
        reason: "missing_reduced_motion_guard",
        triggers,
      });
    }
  }
  return issues;
}

function countLines(content: string): number {
  if (content === "") return 0;
  return content.split(/\r?\n/).length - (content.endsWith("\n") ? 1 : 0);
}

/**
 * Enforce a file-line ratchet. Flags files over `maxLines`, grandfathered files
 * that grew past their exemption cap, and stale exemptions whose file is now
 * `<= maxLines`.
 */
export function checkFileLineLimits(
  options: FileLineLimitOptions,
): readonly FileLineLimitIssue[] {
  const { maxLines, exemptions } = options;
  const issues: FileLineLimitIssue[] = [];

  for (const entry of options.files) {
    const { path, content } = resolveSourceFile(entry);
    const lines = countLines(content);
    const normalized = normalizePath(path);
    const exemptionCap =
      exemptions?.[path] ?? exemptions?.[normalized];

    if (exemptionCap !== undefined) {
      if (lines <= maxLines) {
        issues.push({
          file: path,
          kind: "stale_exemption",
          lines,
          limit: maxLines,
        });
      } else if (lines > exemptionCap) {
        issues.push({
          file: path,
          kind: "exceeds_exemption",
          lines,
          limit: exemptionCap,
        });
      }
    } else if (lines > maxLines) {
      issues.push({
        file: path,
        kind: "exceeds_limit",
        lines,
        limit: maxLines,
      });
    }
  }

  return issues;
}
