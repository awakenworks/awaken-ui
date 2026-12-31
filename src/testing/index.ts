import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { extractCssCustomProperties } from "./boundaries.js";

export {
  buildPaletteContrastPairs,
  checkContrastPairs,
  contrastRatio,
  parseColor,
  relativeLuminance,
  type ContrastIssue,
  type ContrastPair,
  type PaletteContrastShape,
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
  type UnusedStyleImportIssue,
} from "./audit.js";

export {
  applyTokenRatchetBaseline,
  buildTokenRatchetBaseline,
  DEFAULT_RATCHET_KINDS,
  loadTokenRatchetBaseline,
  writeTokenRatchetBaseline,
  type TokenRatchetBaseline,
  type TokenRatchetEvaluation,
  type TokenRatchetIssue,
} from "./ratchet.js";

export {
  checkBrandThemeBridgeParity,
  type BrandThemeBridgeParityIssue,
  type BrandThemeBridgeParityOptions,
  type BrandThemeBridgeParityReason,
  type BrandThemeBridgeShape,
} from "./theme-bridge.js";

export {
  checkForbiddenPatterns,
  NO_RAW_FETCH_RULE,
  NO_RAW_SET_INTERVAL_RULE,
  type CheckForbiddenPatternsOptions,
  type ForbiddenPatternIssue,
  type ForbiddenPatternRule,
} from "./patterns.js";

/**
 * Load every `--ui-*` custom property declared in `@awaken/ui`'s
 * `styles/contract.css` (works from both source and compiled `dist`).
 */
export function loadContractTokens(): Set<string> {
  const here = dirname(fileURLToPath(import.meta.url));
  const contractPath = resolve(here, "../styles/contract.css");
  return extractCssCustomProperties(readFileSync(contractPath, "utf8"));
}

/**
 * Load every CSS custom property declared across all published `@awaken/ui`
 * stylesheets (`contract.css`, `family.css`, `motion.css`, `themes/*`, etc.).
 */
export function loadAllUiDistTokens(): Set<string> {
  const here = dirname(fileURLToPath(import.meta.url));
  const stylesDir = resolve(here, "../styles");
  const tokens = loadContractTokens();
  const walkCss = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) walkCss(abs);
      else if (entry.isFile() && entry.name.endsWith(".css")) {
        for (const token of extractCssCustomProperties(readFileSync(abs, "utf8"))) {
          tokens.add(token);
        }
      }
    }
  };
  walkCss(stylesDir);
  return tokens;
}
