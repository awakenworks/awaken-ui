import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { TokenUsageIssue } from "./boundaries.js";

export const DEFAULT_RATCHET_KINDS: readonly TokenUsageIssue["kind"][] = Object.freeze([
  "raw_hex",
  "raw_color_fn",
  "raw_z_index",
  "global_token_mutation",
]);

export type TokenRatchetBaseline = Readonly<{
  /** Maximum allowed violations per normalized relative file path. */
  readonly maxViolationsByFile: Readonly<Record<string, number>>;
  /**
   * Issue kinds governed by the baseline. Defaults to style-debt kinds
   * (`raw_hex`, `raw_color_fn`, `raw_z_index`, `global_token_mutation`) so
   * `undefined_token` stays strictly fail-closed unless explicitly included.
   */
  readonly kinds?: readonly TokenUsageIssue["kind"][] | undefined;
  /**
   * When `true` (default), flag baseline entries whose actual violation count
   * dropped below the recorded cap so legacy debt only ratchets downward.
   */
  readonly failOnStaleBaseline?: boolean | undefined;
}>;

export type TokenRatchetIssue = Readonly<{
  readonly file: string;
  readonly kind: "new_violations" | "exceeds_baseline" | "stale_baseline";
  readonly count: number;
  readonly baseline: number;
}>;

export type TokenRatchetEvaluation = Readonly<{
  /** Issues whose `kind` is NOT governed by the baseline (always fail-closed). */
  readonly unbaselinedIssues: readonly TokenUsageIssue[];
  /** Ratchet regressions and stale baseline entries. */
  readonly ratchetIssues: readonly TokenRatchetIssue[];
  /** Observed violation counts per file across governed kinds. */
  readonly countsByFile: Readonly<Record<string, number>>;
}>;

function normalizePath(filePath: string): string {
  return filePath.replaceAll("\\", "/");
}

function countByFile(
  issues: readonly TokenUsageIssue[],
  governedKinds: ReadonlySet<TokenUsageIssue["kind"]>,
): { unbaselined: TokenUsageIssue[]; counts: Map<string, number> } {
  const unbaselined: TokenUsageIssue[] = [];
  const counts = new Map<string, number>();
  for (const issue of issues) {
    if (!governedKinds.has(issue.kind)) {
      unbaselined.push(issue);
      continue;
    }
    const file = normalizePath(issue.file);
    counts.set(file, (counts.get(file) ?? 0) + 1);
  }
  return { unbaselined, counts };
}

/**
 * Evaluate `checkTokenUsage` findings against a progressive per-file ratchet
 * baseline. Guarantees zero violations in new files, blocks increases in
 * grandfathered files, and flags stale baselines when debt decreases.
 */
export function applyTokenRatchetBaseline(
  issues: readonly TokenUsageIssue[],
  baseline: TokenRatchetBaseline,
): TokenRatchetEvaluation {
  const governedKinds = new Set<TokenUsageIssue["kind"]>(
    baseline.kinds ?? DEFAULT_RATCHET_KINDS,
  );
  const failOnStale = baseline.failOnStaleBaseline ?? true;
  const { unbaselined, counts } = countByFile(issues, governedKinds);

  const normalizedBaseline = new Map<string, number>();
  for (const [file, cap] of Object.entries(baseline.maxViolationsByFile)) {
    normalizedBaseline.set(normalizePath(file), cap);
  }

  const ratchetIssues: TokenRatchetIssue[] = [];
  const allFiles = new Set<string>([...counts.keys(), ...normalizedBaseline.keys()]);
  for (const file of [...allFiles].sort((a, b) => a.localeCompare(b, "en"))) {
    const actual = counts.get(file) ?? 0;
    const cap = normalizedBaseline.get(file);
    if (cap === undefined) {
      if (actual > 0) {
        ratchetIssues.push({
          file,
          kind: "new_violations",
          count: actual,
          baseline: 0,
        });
      }
      continue;
    }
    if (actual > cap) {
      ratchetIssues.push({
        file,
        kind: "exceeds_baseline",
        count: actual,
        baseline: cap,
      });
    } else if (failOnStale && actual < cap) {
      ratchetIssues.push({
        file,
        kind: "stale_baseline",
        count: actual,
        baseline: cap,
      });
    }
  }

  const countsByFile: Record<string, number> = {};
  for (const [file, count] of [...counts.entries()].sort(([a], [b]) => a.localeCompare(b, "en"))) {
    countsByFile[file] = count;
  }

  return {
    unbaselinedIssues: unbaselined,
    ratchetIssues,
    countsByFile,
  };
}

/**
 * Build a deterministic sorted `TokenRatchetBaseline` snapshot from observed
 * `checkTokenUsage` issues (for `--update-baseline` workflows).
 */
export function buildTokenRatchetBaseline(
  issues: readonly TokenUsageIssue[],
  kinds: readonly TokenUsageIssue["kind"][] = DEFAULT_RATCHET_KINDS,
): TokenRatchetBaseline {
  const governedKinds = new Set<TokenUsageIssue["kind"]>(kinds);
  const { counts } = countByFile(issues, governedKinds);
  const maxViolationsByFile: Record<string, number> = {};
  for (const [file, count] of [...counts.entries()].sort(([a], [b]) => a.localeCompare(b, "en"))) {
    if (count > 0) maxViolationsByFile[file] = count;
  }
  return { maxViolationsByFile };
}

/** Load a JSON `TokenRatchetBaseline` file from disk (or return empty baseline if missing). */
export function loadTokenRatchetBaseline(filePath: string): TokenRatchetBaseline {
  if (!existsSync(filePath)) {
    return { maxViolationsByFile: {} };
  }
  const parsed = JSON.parse(readFileSync(filePath, "utf8")) as Partial<TokenRatchetBaseline>;
  return {
    maxViolationsByFile: parsed.maxViolationsByFile ?? {},
    ...(parsed.kinds !== undefined ? { kinds: parsed.kinds } : {}),
    ...(parsed.failOnStaleBaseline !== undefined
      ? { failOnStaleBaseline: parsed.failOnStaleBaseline }
      : {}),
  };
}

/** Write a deterministic JSON `TokenRatchetBaseline` file to disk. */
export function writeTokenRatchetBaseline(
  filePath: string,
  issues: readonly TokenUsageIssue[],
  kinds: readonly TokenUsageIssue["kind"][] = DEFAULT_RATCHET_KINDS,
): TokenRatchetBaseline {
  const baseline = buildTokenRatchetBaseline(issues, kinds);
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, `${JSON.stringify(baseline, null, 2)}\n`, "utf8");
  return baseline;
}
