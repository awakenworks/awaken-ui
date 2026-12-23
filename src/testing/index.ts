import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { extractCssCustomProperties } from "./boundaries.js";

export {
  checkContrastPairs,
  contrastRatio,
  parseColor,
  relativeLuminance,
  type ContrastIssue,
  type ContrastPair,
  type RgbColor,
} from "./contrast.js";

export {
  checkFileLineLimits,
  checkReducedMotion,
  checkTokenUsage,
  extractCssCustomProperties,
  extractVarReferences,
  type FileLineLimitIssue,
  type FileLineLimitOptions,
  type ReducedMotionIssue,
  type ReducedMotionOptions,
  type SourceFileInput,
  type TokenUsageIssue,
  type TokenUsageOptions,
} from "./boundaries.js";

export {
  runDesignSystemAudit,
  type DesignSystemAuditOptions,
  type DesignSystemAuditReport,
} from "./audit.js";

/**
 * Load every `--ui-*` custom property declared in `@awaken/ui`'s
 * `styles/contract.css` (works from both source and compiled `dist`).
 */
export function loadContractTokens(): Set<string> {
  const here = dirname(fileURLToPath(import.meta.url));
  const contractPath = resolve(here, "../styles/contract.css");
  return extractCssCustomProperties(readFileSync(contractPath, "utf8"));
}
