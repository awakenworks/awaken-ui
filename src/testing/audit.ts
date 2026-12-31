import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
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
import { loadAllUiDistTokens, loadContractTokens } from "./index.js";
import {
  checkForbiddenPatterns,
  type ForbiddenPatternIssue,
  type ForbiddenPatternRule,
} from "./patterns.js";
import {
  applyTokenRatchetBaseline,
  loadTokenRatchetBaseline,
  writeTokenRatchetBaseline,
  type TokenRatchetBaseline,
  type TokenRatchetIssue,
} from "./ratchet.js";

const ROOT_IMPORT_RE = /\bfrom\s+["']@awaken\/ui["']/;
const LAYER_STYLE_RULES = [
  { stylesheet: "@awaken/ui/styles/glassbox.css", layerSubpath: "@awaken/ui/glassbox" },
  { stylesheet: "@awaken/ui/styles/ai.css", layerSubpath: "@awaken/ui/ai" },
  { stylesheet: "@awaken/ui/styles/chat.css", layerSubpath: "@awaken/ui/ai" },
  { stylesheet: "@awaken/ui/styles/workbench.css", layerSubpath: "@awaken/ui/workbench" },
  { stylesheet: "@awaken/ui/styles/suite.css", layerSubpath: "@awaken/ui/suite" },
] as const;
const SOURCE_EXTS = new Set([".ts", ".tsx", ".mts", ".cts"]);
const TOKEN_AUDIT_EXTS = new Set([".css", ".ts", ".tsx", ".mts", ".cts"]);

function walkFiles(
  target: string,
  extensions: ReadonlySet<string>,
  excludePatterns?: readonly RegExp[],
): string[] {
  const info = statSync(target);
  if (info.isFile()) return extensions.has(extname(target)) ? [target] : [];
  const out: string[] = [];
  for (const entry of readdirSync(target, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".git") continue;
    const abs = join(target, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(abs, extensions, excludePatterns));
    else if (extensions.has(extname(entry.name))) {
      const normalized = abs.replaceAll("\\", "/");
      if (excludePatterns?.some((re) => re.test(normalized))) continue;
      out.push(abs);
    }
  }
  return out.sort();
}

function loadDirInputs(
  dirs: readonly string[],
  extensions: ReadonlySet<string>,
  baseDir?: string,
  excludePatterns?: readonly RegExp[],
): SourceFileInput[] {
  const seen = new Set<string>();
  const inputs: SourceFileInput[] = [];
  for (const dir of dirs) {
    const root = baseDir ?? dir;
    for (const abs of walkFiles(dir, extensions, excludePatterns)) {
      if (seen.has(abs)) continue;
      seen.add(abs);
      inputs.push({
        path: relative(root, abs).replaceAll("\\", "/"),
        content: readFileSync(abs, "utf8"),
      });
    }
  }
  return inputs;
}

export interface DesignSystemAuditOptions {
  /** Root source directory (or file list) scanned for deprecated `@awaken/ui` root imports. */
  readonly srcDir?: string | undefined;
  /** Stylesheet directory (or explicit CSS files) checked for `prefers-reduced-motion` guards. */
  readonly stylesDir?: string | undefined;
  readonly cssFiles?: readonly SourceFileInput[] | undefined;
  /** Optional WCAG contrast pairs to verify. */
  readonly contrastPairs?: readonly ContrastPair[] | undefined;
  /** Optional token-usage check options (auto-merged with `@awaken/ui` tokens). */
  readonly tokenUsage?: Readonly<{
    readonly files?: readonly SourceFileInput[] | undefined;
    /** Optional directories to walk automatically instead of pre-loading `files`. */
    readonly dirs?: readonly string[] | undefined;
    readonly baseDir?: string | undefined;
    readonly excludePatterns?: readonly RegExp[] | undefined;
    /** Include tokens from all `@awaken/ui` dist stylesheets (`family.css`, `motion.css`, etc.) in addition to `contract.css`. Defaults to `true`. */
    readonly includeAllUiTokens?: boolean | undefined;
    readonly extraTokens?: ReadonlySet<string> | readonly string[] | undefined;
    readonly allowedPrefixes?: readonly string[] | undefined;
    readonly disallowRawHexInExtensions?: readonly string[] | undefined;
    readonly allowedRawColorFiles?: readonly (string | RegExp)[] | undefined;
    readonly disallowRawColorFunctions?: boolean | undefined;
    readonly disallowRawZIndex?: boolean | undefined;
    readonly disallowRawZIndexInExtensions?: readonly string[] | undefined;
    readonly disallowGlobalTokenMutation?: boolean | undefined;
    /** Optional progressive per-file ratchet baseline (object or JSON file path). */
    readonly ratchetBaseline?: TokenRatchetBaseline | string | undefined;
    /** When `true`, fail if `ratchetBaseline` still contains any non-zero file entries (locks a zeroed-out repo permanently at 0). */
    readonly forbidNonEmptyRatchetBaseline?: boolean | undefined;
    /** When `ratchetBaseline` is a file path and `updateBaseline` is `true`, rewrite the baseline file with current counts. */
    readonly updateBaseline?: boolean | undefined;
  }> | undefined;
  /** Optional file line-limit ratchet check. */
  readonly fileLineLimits?: Readonly<{
    readonly files?: readonly SourceFileInput[] | undefined;
    /** Optional directories to walk automatically instead of pre-loading `files`. */
    readonly dirs?: readonly string[] | undefined;
    readonly baseDir?: string | undefined;
    readonly excludePatterns?: readonly RegExp[] | undefined;
    readonly maxLines: number;
    readonly exemptions?: Readonly<Record<string, number>> | undefined;
  }> | undefined;
  /** Optional declarative forbidden-pattern checks (e.g. raw `setInterval(` or `fetch(` in UI components). */
  readonly forbiddenPatterns?: Readonly<{
    readonly files?: readonly SourceFileInput[] | undefined;
    readonly dirs?: readonly string[] | undefined;
    readonly baseDir?: string | undefined;
    readonly excludePatterns?: readonly RegExp[] | undefined;
    readonly rules: readonly ForbiddenPatternRule[];
  }> | undefined;
}

export interface UnusedStyleImportIssue {
  readonly file: string;
  readonly stylesheet: string;
  readonly expectedLayer: string;
}

export interface DesignSystemAuditReport {
  readonly ok: boolean;
  readonly issuesCount: number;
  readonly contrastIssues: readonly ContrastIssue[];
  readonly reducedMotionIssues: readonly ReducedMotionIssue[];
  readonly tokenIssues: readonly TokenUsageIssue[];
  readonly tokenRatchetIssues: readonly TokenRatchetIssue[];
  readonly fileLineIssues: readonly FileLineLimitIssue[];
  readonly patternIssues: readonly ForbiddenPatternIssue[];
  readonly rootImportFiles: readonly string[];
  readonly unusedStyleImports: readonly UnusedStyleImportIssue[];
}

/**
 * High-level single-call design-system audit for consuming products.
 * Combines contrast, reduced-motion, token usage, file-line ratchet,
 * deprecated root-import, and unused layer stylesheet checks into one report.
 */
export function runDesignSystemAudit(options: DesignSystemAuditOptions): DesignSystemAuditReport {
  const contrastIssues = options.contrastPairs ? checkContrastPairs(options.contrastPairs) : [];

  const resolvedCssFiles: SourceFileInput[] = [
    ...(options.cssFiles ?? []),
    ...(options.stylesDir ? walkFiles(options.stylesDir, new Set([".css"])) : []),
  ];
  const reducedMotionIssues: readonly ReducedMotionIssue[] =
    resolvedCssFiles.length > 0 ? checkReducedMotion({ cssFiles: resolvedCssFiles }) : [];

  let tokenIssues: readonly TokenUsageIssue[] = [];
  let tokenRatchetIssues: readonly TokenRatchetIssue[] = [];
  if (options.tokenUsage) {
    const definedTokens =
      options.tokenUsage.includeAllUiTokens === false ? loadContractTokens() : loadAllUiDistTokens();
    for (const tok of options.tokenUsage.extraTokens ?? []) definedTokens.add(tok);
    const tokenDirs = options.tokenUsage.dirs ?? (!options.tokenUsage.files && options.srcDir ? [options.srcDir] : []);
    const tokenFiles: SourceFileInput[] = [
      ...(options.tokenUsage.files ?? []),
      ...(tokenDirs.length > 0
        ? loadDirInputs(
            tokenDirs,
            TOKEN_AUDIT_EXTS,
            options.tokenUsage.baseDir ?? options.srcDir,
            options.tokenUsage.excludePatterns,
          )
        : []),
    ];
    const rawTokenIssues = checkTokenUsage({
      files: tokenFiles,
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
      ...(options.tokenUsage.disallowRawColorFunctions !== undefined
        ? { disallowRawColorFunctions: options.tokenUsage.disallowRawColorFunctions }
        : {}),
      ...(options.tokenUsage.disallowRawZIndex !== undefined
        ? { disallowRawZIndex: options.tokenUsage.disallowRawZIndex }
        : {}),
      ...(options.tokenUsage.disallowRawZIndexInExtensions !== undefined
        ? { disallowRawZIndexInExtensions: options.tokenUsage.disallowRawZIndexInExtensions }
        : {}),
      ...(options.tokenUsage.disallowGlobalTokenMutation !== undefined
        ? { disallowGlobalTokenMutation: options.tokenUsage.disallowGlobalTokenMutation }
        : {}),
    });

    if (options.tokenUsage.ratchetBaseline !== undefined) {
      const baseline =
        typeof options.tokenUsage.ratchetBaseline === "string"
          ? options.tokenUsage.updateBaseline
            ? writeTokenRatchetBaseline(options.tokenUsage.ratchetBaseline, rawTokenIssues)
            : loadTokenRatchetBaseline(options.tokenUsage.ratchetBaseline)
          : options.tokenUsage.ratchetBaseline;
      const evaluated = applyTokenRatchetBaseline(rawTokenIssues, baseline);
      tokenIssues = evaluated.unbaselinedIssues;
      const nonEmptyIssues: TokenRatchetIssue[] = options.tokenUsage.forbidNonEmptyRatchetBaseline
        ? Object.entries(baseline.maxViolationsByFile)
            .filter(([, cap]) => cap > 0)
            .map(([file, cap]) => ({
              file,
              kind: "stale_baseline" as const,
              count: 0,
              baseline: cap,
            }))
        : [];
      tokenRatchetIssues = [...evaluated.ratchetIssues, ...nonEmptyIssues];
    } else {
      tokenIssues = rawTokenIssues;
    }
  }

  let fileLineIssues: readonly FileLineLimitIssue[] = [];
  if (options.fileLineLimits) {
    const lineDirs =
      options.fileLineLimits.dirs ?? (!options.fileLineLimits.files && options.srcDir ? [options.srcDir] : []);
    const lineFiles: SourceFileInput[] = [
      ...(options.fileLineLimits.files ?? []),
      ...(lineDirs.length > 0
        ? loadDirInputs(
            lineDirs,
            TOKEN_AUDIT_EXTS,
            options.fileLineLimits.baseDir ?? options.srcDir,
            options.fileLineLimits.excludePatterns,
          )
        : []),
    ];
    fileLineIssues = checkFileLineLimits({
      files: lineFiles,
      maxLines: options.fileLineLimits.maxLines,
      ...(options.fileLineLimits.exemptions !== undefined
        ? { exemptions: options.fileLineLimits.exemptions }
        : {}),
    });
  }

  let patternIssues: readonly ForbiddenPatternIssue[] = [];
  if (options.forbiddenPatterns) {
    const patternDirs =
      options.forbiddenPatterns.dirs
      ?? (!options.forbiddenPatterns.files && options.srcDir ? [options.srcDir] : []);
    const patternFiles: SourceFileInput[] = [
      ...(options.forbiddenPatterns.files ?? []),
      ...(patternDirs.length > 0
        ? loadDirInputs(
            patternDirs,
            SOURCE_EXTS,
            options.forbiddenPatterns.baseDir ?? options.srcDir,
            options.forbiddenPatterns.excludePatterns,
          )
        : []),
    ];
    patternIssues = checkForbiddenPatterns({
      files: patternFiles,
      rules: options.forbiddenPatterns.rules,
    });
  }

  const rootImportFiles: string[] = [];
  const unusedStyleImports: UnusedStyleImportIssue[] = [];
  if (options.srcDir) {
    const scannedFiles = walkFiles(options.srcDir, SOURCE_EXTS).map((file) => ({
      file,
      content: readFileSync(file, "utf8"),
    }));
    for (const { file, content } of scannedFiles) {
      if (ROOT_IMPORT_RE.test(content)) {
        rootImportFiles.push(file);
      }
    }
    if (rootImportFiles.length === 0) {
      for (const rule of LAYER_STYLE_RULES) {
        const layerUsed = scannedFiles.some(
          ({ content }) =>
            content.includes(`"${rule.layerSubpath}"`) || content.includes(`'${rule.layerSubpath}'`),
        );
        if (layerUsed) continue;
        for (const { file, content } of scannedFiles) {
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
  }

  const issuesCount =
    contrastIssues.length
    + reducedMotionIssues.length
    + tokenIssues.length
    + tokenRatchetIssues.length
    + fileLineIssues.length
    + patternIssues.length
    + rootImportFiles.length
    + unusedStyleImports.length;

  return {
    ok: issuesCount === 0,
    issuesCount,
    contrastIssues,
    reducedMotionIssues,
    tokenIssues,
    tokenRatchetIssues,
    fileLineIssues,
    patternIssues,
    rootImportFiles,
    unusedStyleImports,
  };
}
