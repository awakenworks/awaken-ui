import { readFileSync } from "node:fs";
import type { SourceFileInput } from "./boundaries.js";

export interface ForbiddenPatternRule {
  /** Stable identifier reported in audit issues. */
  readonly id: string;
  /** Pattern matched against comment-stripped source text. */
  readonly pattern: RegExp;
  /** Human-readable guidance explaining the preferred alternative. */
  readonly message: string;
  /** Optional path filters; when omitted, the rule applies to all scanned files. */
  readonly include?: readonly (string | RegExp)[] | undefined;
  /** Optional path exemptions (exact path, suffix, or RegExp). */
  readonly exclude?: readonly (string | RegExp)[] | undefined;
}

export interface ForbiddenPatternIssue {
  readonly file: string;
  readonly ruleId: string;
  readonly line: number;
  readonly match: string;
  readonly message: string;
}

export interface CheckForbiddenPatternsOptions {
  readonly files: readonly SourceFileInput[];
  readonly rules: readonly ForbiddenPatternRule[];
}

/** Built-in rule flagging raw `setInterval(` calls outside approved hooks/schedulers. */
export const NO_RAW_SET_INTERVAL_RULE: ForbiddenPatternRule = {
  id: "no_raw_set_interval",
  pattern: /\b(?:window\.|globalThis\.)?setInterval\s*\(/,
  message: "Prefer @awaken/ui/headless useVisibilityInterval instead of raw setInterval.",
};

/** Built-in rule flagging raw `fetch(` calls directly inside UI component trees. */
export const NO_RAW_FETCH_RULE: ForbiddenPatternRule = {
  id: "no_raw_fetch",
  pattern: /\b(?:window\.|globalThis\.)?fetch\s*\(/,
  message: "Route network calls through a single typed transport/API module instead of raw fetch in UI files.",
};

function normalizePath(path: string): string {
  return path.replaceAll("\\", "/");
}

function matchesAny(path: string, filters: readonly (string | RegExp)[]): boolean {
  const norm = normalizePath(path);
  return filters.some((entry) =>
    typeof entry === "string" ? norm === entry || norm.endsWith(entry) : entry.test(norm),
  );
}

function stripJsCommentsPreservingLines(content: string): string {
  return content
    .replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, " "))
    .replace(/(^|[^:\\])\/\/[^\n]*/g, (line, prefix: string) => `${prefix}${" ".repeat(line.length - prefix.length)}`);
}

function lineAtOffset(text: string, offset: number): number {
  let line = 1;
  for (let i = 0; i < offset && i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function toGlobalRegex(pattern: RegExp): RegExp {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  return new RegExp(pattern.source, flags);
}

/**
 * Scan source files against declarative forbidden-pattern rules (e.g. raw
 * `setInterval(` or raw `fetch(` inside UI components), ignoring commented-out
 * references while preserving exact 1-indexed line numbers.
 */
export function checkForbiddenPatterns(
  options: CheckForbiddenPatternsOptions,
): readonly ForbiddenPatternIssue[] {
  const issues: ForbiddenPatternIssue[] = [];

  for (const entry of options.files) {
    const file = typeof entry === "string" ? entry : entry.path;
    const content = typeof entry === "string" ? readFileSync(entry, "utf8") : entry.content;
    const stripped = stripJsCommentsPreservingLines(content);

    for (const rule of options.rules) {
      if (rule.include && rule.include.length > 0 && !matchesAny(file, rule.include)) continue;
      if (rule.exclude && rule.exclude.length > 0 && matchesAny(file, rule.exclude)) continue;
      const re = toGlobalRegex(rule.pattern);
      for (const match of stripped.matchAll(re)) {
        issues.push({
          file,
          ruleId: rule.id,
          line: lineAtOffset(stripped, match.index ?? 0),
          match: match[0],
          message: rule.message,
        });
      }
    }
  }

  return issues;
}
