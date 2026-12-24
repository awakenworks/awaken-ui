import { MOTION_TOKENS, type MotionTimingConstants } from "../motion/interactions.js";
import type { BrandMarkName } from "./marks.js";

export { MOTION_TOKENS };
export type { MotionTimingConstants as MotionTokenSet };
export {
  createBrandThemeCss,
  type BrandResolvedPalette,
  type BrandThemeBridgeOptions,
  type BrandThemeBridgeResult,
  type BrandThemeContrastIssue,
  type BrandThemeSchemeInput,
} from "./theme-bridge.js";

export type FamilyScheme = "light" | "dark";

export interface FamilyPalette {
  readonly bg: string;
  readonly canvas: string;
  readonly surface: string;
  readonly soft: string;
  readonly border: string;
  readonly borderStrong: string;
  readonly text: string;
  readonly strong: string;
  readonly muted: string;
  readonly faint: string;
  readonly accent: string;
  readonly accentHover: string;
  readonly onAccent: string;
  readonly decision: string;
  readonly success: string;
  readonly warning: string;
  readonly danger: string;
  readonly dangerHover: string;
  readonly onDanger: string;
  readonly info: string;
}

export interface FontStackSet {
  readonly body: string;
  readonly mono: string;
}

export const FONT_STACKS: Readonly<FontStackSet> = Object.freeze({
  body: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", Roboto, sans-serif',
  mono: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
});

const SHARED_STATUS = Object.freeze({
  light: Object.freeze({
    decision: "#5c43b2",
    success: "#2c704f",
    warning: "#784003",
    danger: "#a33a32",
    dangerHover: "#7e2924",
    onDanger: "#ffffff",
    info: "#28668f",
  }),
  dark: Object.freeze({
    decision: "#a392ff",
    success: "#80c79b",
    warning: "#f0c572",
    danger: "#fa8c86",
    dangerHover: "#ffaaa5",
    onDanger: "#240b09",
    info: "#80b9e2",
  }),
});

const WORKS_PALETTE: Readonly<Record<FamilyScheme, FamilyPalette>> = Object.freeze({
  light: Object.freeze({
    bg: "oklch(99.2% 0.003 80)",
    canvas: "oklch(98% 0.004 75)",
    surface: "#ffffff",
    soft: "oklch(96.5% 0.005 80)",
    border: "oklch(91.5% 0.006 80)",
    borderStrong: "oklch(86% 0.008 80)",
    text: "oklch(18% 0.02 260)",
    strong: "oklch(12% 0.02 260)",
    muted: "oklch(48% 0.01 260)",
    faint: "oklch(55% 0.008 260)",
    accent: "oklch(54% 0.14 252)",
    accentHover: "oklch(48% 0.14 255)",
    onAccent: "#ffffff",
    ...SHARED_STATUS.light,
  }),
  dark: Object.freeze({
    bg: "oklch(14.5% 0 0)",
    canvas: "oklch(12% 0 0)",
    surface: "oklch(18.5% 0 0)",
    soft: "oklch(22.5% 0 0)",
    border: "oklch(28% 0 0)",
    borderStrong: "oklch(40% 0 0)",
    text: "oklch(94% 0 0)",
    strong: "#ffffff",
    muted: "oklch(68% 0 0)",
    faint: "oklch(60% 0 0)",
    accent: "oklch(70% 0.15 240)",
    accentHover: "oklch(76% 0.14 240)",
    onAccent: "#080d12",
    ...SHARED_STATUS.dark,
  }),
});

/**
 * Structured Awaken family palettes across light and dark schemes.
 * Mirrors `brand/family.css` and `brand/marks.ts` (`decision`) 1:1 so non-CSS
 * renderers (Remotion, SVG, OG cards, video overlays) never hand-copy hex codes.
 */
export const FAMILY_PALETTES: Readonly<Record<BrandMarkName, Readonly<Record<FamilyScheme, FamilyPalette>>>> =
  Object.freeze({
    works: WORKS_PALETTE,
    agents: Object.freeze({
      light: Object.freeze({
        bg: "#f4f6f7",
        canvas: "#eef1f3",
        surface: "#ffffff",
        soft: "#f0f2f4",
        border: "#e0e4e8",
        borderStrong: "#c4ccd3",
        text: "#161d24",
        strong: "#080d12",
        muted: "#565f68",
        faint: "#66727c",
        accent: "#0f7d8c",
        accentHover: "#0b626f",
        onAccent: "#ffffff",
        ...SHARED_STATUS.light,
      }),
      dark: Object.freeze({
        bg: "#0b1216",
        canvas: "#0e171c",
        surface: "#131e23",
        soft: "#1d2b32",
        border: "#28373e",
        borderStrong: "#3c4d55",
        text: "#d6dde1",
        strong: "#f1f6f8",
        muted: "#93a0a7",
        faint: "#87959e",
        accent: "#3fb3c2",
        accentHover: "#57c3d1",
        onAccent: "#03161a",
        ...SHARED_STATUS.dark,
      }),
    }),
    workforce: Object.freeze({
      light: Object.freeze({
        ...WORKS_PALETTE.light,
        accent: "#b94218",
        accentHover: "#993411",
        onAccent: "#ffffff",
      }),
      dark: Object.freeze({
        ...WORKS_PALETTE.dark,
        accent: "#f07c4e",
        accentHover: "#f5946d",
        onAccent: "#140b07",
      }),
    }),
    objects: Object.freeze({
      light: Object.freeze({
        ...WORKS_PALETTE.light,
        accent: "#b45309",
        accentHover: "#92400e",
        onAccent: "#fffaf0",
      }),
      dark: Object.freeze({
        ...WORKS_PALETTE.dark,
        accent: "#f59e0b",
        accentHover: "#fbbf24",
        onAccent: "#1c1202",
      }),
    }),
    data: Object.freeze({
      light: Object.freeze({
        ...WORKS_PALETTE.light,
        accent: "#1d4ed8",
        accentHover: "#1e40af",
        onAccent: "#ffffff",
      }),
      dark: Object.freeze({
        ...WORKS_PALETTE.dark,
        accent: "#60a5fa",
        accentHover: "#93c5fd",
        onAccent: "#09152b",
      }),
    }),
    field: Object.freeze({
      light: Object.freeze({
        ...WORKS_PALETTE.light,
        accent: "#15803d",
        accentHover: "#166534",
        onAccent: "#ffffff",
      }),
      dark: Object.freeze({
        ...WORKS_PALETTE.dark,
        accent: "#4ade80",
        accentHover: "#86efac",
        onAccent: "#041c0d",
      }),
    }),
  });

/** Returns the frozen palette for a canonical Awaken brand and color scheme. */
export function resolveFamilyPalette(
  brand: BrandMarkName,
  scheme: FamilyScheme,
): FamilyPalette {
  const family = FAMILY_PALETTES[brand];
  if (!family) {
    throw new Error(`Unknown Awaken brand palette: ${String(brand)}`);
  }
  const palette = family[scheme];
  if (!palette) {
    throw new Error(`Unknown color scheme: ${String(scheme)}`);
  }
  return palette;
}
