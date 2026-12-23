import type { ContrastPair } from "../internal/color-contrast.js";

export {
  checkContrastPairs,
  contrastRatio,
  parseColor,
  relativeLuminance,
  type ContrastIssue,
  type ContrastPair,
  type RgbColor,
} from "../internal/color-contrast.js";

export interface PaletteContrastShape {
  readonly text: string;
  readonly muted: string;
  readonly surface: string;
  readonly accent: string;
  readonly onAccent: string;
}

/**
 * Builds the three standard WCAG AA contrast pairs (`text on surface`,
 * `muted on surface`, `onAccent on accent`) from any product or family palette.
 */
export function buildPaletteContrastPairs(
  palette: PaletteContrastShape,
  prefix = "palette",
  minRatio = 4.5,
): ContrastPair[] {
  return [
    { name: `${prefix}: text on surface`, fg: palette.text, bg: palette.surface, minRatio },
    { name: `${prefix}: muted on surface`, fg: palette.muted, bg: palette.surface, minRatio },
    { name: `${prefix}: onAccent on accent`, fg: palette.onAccent, bg: palette.accent, minRatio },
  ];
}
