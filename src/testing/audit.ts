import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import {
  checkFileLineLimits,
  checkReducedMotion,
  checkTokenUsage,
  type FileLineLimitIssue,
  type ReducedMotionIssue,
  type SourceFileInput,
  type TokenUsageIssue,
} from "./boundaries.js";
import { checkContrastPairs, type ContrastIssue, type ContrastPair } from "./contrast.js";
import { loadContractTokens } from "./index.js";

const ROOT_IMPORT_RE = /\bfrom\s+["']@awaken\/ui["']/;
const SOURCE_EXTS = new Set([".ts", ".tsx", ".mts", ".cts"]);

function walkFiles(target: string, extensions: ReadonlySet<string>): string[] {
  const info = statSync(target);
  if (info.isFile()) return extensions.has(extname(target)) ? [target] : [];
  const out: string[] = [];
  for (const entry of readdirSync(target, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".git") continue;
    const abs = join(target, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(abs, extensions));
    else if (extensions.has(extname(entry.name))) out.push(abs);
  }
  return out;
}

export interface DesignSystemAuditOptions {
  /** Root source directory (or file list) scanned for deprecated `@awaken/ui` root imports. */
  readonly srcDir?: string | undefined;
  /** Stylesheet directory (or explicit CSS files) checked for `prefers-reduced-motion` guards. */
  readonly stylesDir?: string | undefined;
  readonly cssFiles?: readonly SourceFileInput[] | undefined;
  /** Optional WCAG contrast pairs to verify. */
  readonly contrastPairs?: readonly ContrastPair[] | undefined;
  /** Optional token-usage check options (auto-merged with `@awaken/ui` contract tokens). */
  readonly tokenUsage?: Readonly<{
    readonly files: readonly SourceFileInput[];
    readonly extraTokens?: ReadonlySet<string> | readonly string[];
    readonly allowedPrefixes?: readonly string[];
    readonly disallowRawHexInExtensions?: readonly string[];
    readonly allowedRawColorFiles?: readonly (string | RegExp)[];
  }> | undefined;
  /** Optional file line-limit ratchet check. */
  readonly fileLineLimits?: Readonly<{
    readonly files: readonly SourceFileInput[];
    readonly maxLines: number;
    readonly exemptions?: Readonly<Record<string, number>>;
  }> | undefined;
}

export interface DesignSystemAuditReport {
  readonly ok: boolean;
  readonly issuesCount: number;
  readonly contrastIssues: readonly ContrastIssue[];
  readonly reducedMotionIssues: readonly ReducedMotionIssue[];
  readonly tokenIssues: readonly TokenUsageIssue[];
  readonly fileLineIssues: readonly FileLineLimitIssue[];
  readonly rootImportFiles: readonly string[];
}

/**
 * High-level single-call design-system audit for consuming products.
 * Combines contrast, reduced-motion, token usage, file-line ratchet, and
 * deprecated root-import checks into one structured report.
 */
export function runDesignSystemAudit(options: DesignSystemAuditOptions): DesignSystemAuditReport {
  const contrastIssues = options.contrastPairs ? checkContrastPairs(options.contrastPairs) : [];

  const resolvedCssFiles: SourceFileInput[] = [
    ...(options.cssFiles ?? []),
    ...(options.stylesDir ? walkFiles(options.stylesDir, new Set([".css"])) : []),
  ];
  const reducedMotionIssues: ReducedMotionIssue[] = [];
  for (const cssFile of resolvedCssFiles) {
    reducedMotionIssues.push(...checkReducedMotion({ cssFiles: [cssFile] }));
  }

  let tokenIssues: readonly TokenUsageIssue[] = [];
  if (options.tokenUsage) {
    const definedTokens = loadContractTokens();
    for (const tok of options.tokenUsage.extraTokens ?? []) definedTokens.add(tok);
    tokenIssues = checkTokenUsage({
      files: options.tokenUsage.files,
      definedTokens,
      ...(options.tokenUsage.allowedPrefixes !== undefined
        ? { allowedPrefixes: options.tokenUsage.allowedPrefixes }
        : {}),
      ...(options.tokenUsage.disallowRawHexInExtensions !== undefined
        ? { disallowRawHexInExtensions: options.tokenUsage.disallowRawHexInExtensions }
        : {}),
      ...(options.tokenUsage.allowedRawColorFiles !== undefined
        ? { allowedRawColorFiles: options.tokenUsage.allowedRawColorFiles }
        : {}),
    });
  }

  const fileLineIssues = options.fileLineLimits
    ? checkFileLineLimits(options.fileLineLimits)
    : [];

  const rootImportFiles: string[] = [];
  if (options.srcDir) {
    for (const file of walkFiles(options.srcDir, SOURCE_EXTS)) {
      const content = readFileSync(file, "utf8");
      if (ROOT_IMPORT_RE.test(content)) {
        rootImportFiles.push(file);
      }
    }
  }

  const issuesCount =
    contrastIssues.length
    + reducedMotionIssues.length
    + tokenIssues.length
    + fileLineIssues.length
    + rootImportFiles.length;

  return {
    ok: issuesCount === 0,
    issuesCount,
    contrastIssues,
    reducedMotionIssues,
    tokenIssues,
    fileLineIssues,
    rootImportFiles,
  };
}
