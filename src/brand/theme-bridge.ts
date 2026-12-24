import {
  checkContrastPairs,
  contrastRatio,
  type ContrastIssue,
  type ContrastPair,
} from "../internal/color-contrast.js";

export interface BrandThemeSchemeInput {
  /** Page canvas color (e.g. `#f4f1eb` or `oklch(...)`). */
  readonly canvas: string;
  /** Primary card / surface color (e.g. `#fffdfa`). */
  readonly surface: string;
  /** Primary foreground text color (e.g. `#1c1917`). */
  readonly text: string;
  /** Brand primary accent color (e.g. `#a8470d`). */
  readonly accent: string;
  /** Optional muted secondary text color (auto-selected for AA contrast if omitted). */
  readonly muted?: string | undefined;
  /** Optional default hairline border color (auto-derived via oklab `color-mix` if omitted). */
  readonly border?: string | undefined;
  /** Optional strong control border color (auto-derived via oklab `color-mix` if omitted). */
  readonly borderStrong?: string | undefined;
  /** Optional accent hover color (auto-derived via oklab `color-mix` if omitted). */
  readonly accentHover?: string | undefined;
  /** Optional foreground on accent fill (auto-selected between white/dark ink for maximum contrast if omitted). */
  readonly onAccent?: string | undefined;
  /** Optional semantic status overrides (default to Awaken WCAG AA light/dark status tokens). */
  readonly decision?: string | undefined;
  readonly success?: string | undefined;
  readonly warning?: string | undefined;
  readonly danger?: string | undefined;
  readonly dangerHover?: string | undefined;
  readonly onDanger?: string | undefined;
  /** Optional custom selector override (defaults to `[data-brand="<brand>"]` or `[data-brand="<brand>"][data-theme="<themeAttr>"]`). */
  readonly selector?: string | undefined;
  /** Optional custom `data-theme` attribute value (e.g. `"daylight"` or `"dark"`). */
  readonly themeAttr?: string | undefined;
  /** Optional explicit token overrides (`--ui-*` or custom properties) merged last. */
  readonly overrides?: Readonly<Record<string, string>> | undefined;
}

export interface BrandThemeBridgeOptions {
  /** Brand identifier used in `[data-brand="<brand>"]` selectors. */
  readonly brand: string;
  /** Light color-scheme seed colors. */
  readonly light?: BrandThemeSchemeInput | undefined;
  /** Dark color-scheme seed colors. */
  readonly dark?: BrandThemeSchemeInput | undefined;
  /** Wrap emitted CSS in `@layer awaken.tokens` (defaults to `true`). */
  readonly layered?: boolean | undefined;
  /** Minimum WCAG contrast ratio for text and semantic pairs (defaults to `4.5`). */
  readonly minContrastRatio?: number | undefined;
  /** Throw an Error if any derived WCAG AA contrast pair fails (defaults to `false`). */
  readonly strict?: boolean | undefined;
}

export type BrandThemeContrastIssue = ContrastIssue;

export interface BrandResolvedPalette {
  readonly text: string;
  readonly muted: string;
  readonly surface: string;
  readonly accent: string;
  readonly onAccent: string;
}

export interface BrandThemeBridgeResult {
  /** Deterministic layered CSS ready to write to a stylesheet or serve virtually. */
  readonly css: string;
  /** Emitted CSS custom property map per scheme (`light` / `dark`). */
  readonly tokensByScheme: Readonly<Partial<Record<"light" | "dark", Readonly<Record<string, string>>>>>;
  /** Resolved concrete palette per scheme, compatible with `@awaken/ui/testing` `buildPaletteContrastPairs`. */
  readonly resolvedPalettes: Readonly<Partial<Record<"light" | "dark", BrandResolvedPalette>>>;
  /** All WCAG AA contrast failures across the provided schemes. */
  readonly contrastIssues: readonly BrandThemeContrastIssue[];
  /** `true` when zero WCAG contrast failures exist. */
  readonly ok: boolean;
}

const DEFAULT_STATUS_BY_SCHEME = Object.freeze({
  light: Object.freeze({
    muted: "#57534e",
    decision: "#5c43b2",
    success: "#235c40",
    warning: "#784003",
    danger: "#a33a32",
    dangerHover: "#7e2924",
    onDanger: "#ffffff",
    overlay: "rgb(15 23 42 / 38%)",
  }),
  dark: Object.freeze({
    muted: "#a8a29e",
    decision: "#a392ff",
    success: "#80c79b",
    warning: "#f0c572",
    danger: "#fa8c86",
    dangerHover: "#ffaaa5",
    onDanger: "#240b09",
    overlay: "rgb(0 0 0 / 56%)",
  }),
});

function pickAccessibleOnColor(background: string): string {
  const whiteRatio = contrastRatio("#ffffff", background);
  const darkRatio = contrastRatio("#111418", background);
  return whiteRatio >= darkRatio ? "#ffffff" : "#111418";
}

function buildSchemeTokens(
  scheme: "light" | "dark",
  input: BrandThemeSchemeInput,
  minContrastRatio: number,
): {
  selector: string;
  tokens: Record<string, string>;
  pairs: ContrastPair[];
} {
  const defaults = DEFAULT_STATUS_BY_SCHEME[scheme];
  const muted = input.muted ?? defaults.muted;
  const onAccent = input.onAccent ?? pickAccessibleOnColor(input.accent);
  const decision = input.decision ?? defaults.decision;
  const success = input.success ?? defaults.success;
  const warning = input.warning ?? defaults.warning;
  const danger = input.danger ?? defaults.danger;
  const dangerHover = input.dangerHover ?? defaults.dangerHover;
  const onDanger = input.onDanger ?? defaults.onDanger;

  const hoverMixTarget = scheme === "light" ? "#000000" : "#ffffff";
  const border = input.border ?? `color-mix(in oklab, ${input.text} 14%, ${input.surface})`;
  const borderStrong = input.borderStrong ?? `color-mix(in oklab, ${input.text} 24%, ${input.surface})`;
  const accentHover = input.accentHover ?? `color-mix(in oklab, ${input.accent} 86%, ${hoverMixTarget})`;
  const accentSoft = `color-mix(in oklab, ${input.accent} ${scheme === "light" ? "10%" : "16%"}, ${input.surface})`;
  const surfaceMuted = `color-mix(in oklab, ${input.surface} 86%, ${input.canvas})`;
  const surfaceHover = `color-mix(in oklab, ${input.surface} 93%, ${input.text})`;
  const softPct = scheme === "light" ? "10%" : "18%";

  const tokens: Record<string, string> = {
    "--ui-color-canvas": input.canvas,
    "--ui-color-surface": input.surface,
    "--ui-color-surface-muted": surfaceMuted,
    "--ui-color-surface-raised": input.surface,
    "--ui-color-surface-hover": surfaceHover,
    "--ui-color-overlay": defaults.overlay,
    "--ui-color-text": input.text,
    "--ui-color-text-muted": muted,
    "--ui-color-border": border,
    "--ui-color-border-strong": borderStrong,
    "--ui-color-focus": input.accent,
    "--ui-color-accent": input.accent,
    "--ui-color-accent-hover": accentHover,
    "--ui-color-accent-soft": accentSoft,
    "--ui-color-on-accent": onAccent,
    "--ui-color-decision": decision,
    "--ui-color-success": success,
    "--ui-color-success-soft": `color-mix(in oklab, ${success} ${softPct}, ${input.surface})`,
    "--ui-color-warning": warning,
    "--ui-color-warning-text": warning,
    "--ui-color-warning-soft": `color-mix(in oklab, ${warning} ${softPct}, ${input.surface})`,
    "--ui-color-danger": danger,
    "--ui-color-danger-hover": dangerHover,
    "--ui-color-danger-soft": `color-mix(in oklab, ${danger} ${softPct}, ${input.surface})`,
    "--ui-color-on-danger": onDanger,
  };

  if (input.overrides) {
    for (const [key, value] of Object.entries(input.overrides)) {
      tokens[key] = value;
    }
  }

  const pairs: ContrastPair[] = [
    { name: `${scheme}.text on surface`, fg: tokens["--ui-color-text"]!, bg: tokens["--ui-color-surface"]!, minRatio: minContrastRatio },
    { name: `${scheme}.text on canvas`, fg: tokens["--ui-color-text"]!, bg: tokens["--ui-color-canvas"]!, minRatio: minContrastRatio },
    { name: `${scheme}.text-muted on surface`, fg: tokens["--ui-color-text-muted"]!, bg: tokens["--ui-color-surface"]!, minRatio: minContrastRatio },
    { name: `${scheme}.accent on surface`, fg: tokens["--ui-color-accent"]!, bg: tokens["--ui-color-surface"]!, minRatio: minContrastRatio },
    { name: `${scheme}.on-accent on accent`, fg: tokens["--ui-color-on-accent"]!, bg: tokens["--ui-color-accent"]!, minRatio: minContrastRatio },
    { name: `${scheme}.decision on surface`, fg: tokens["--ui-color-decision"]!, bg: tokens["--ui-color-surface"]!, minRatio: minContrastRatio },
    { name: `${scheme}.success on surface`, fg: tokens["--ui-color-success"]!, bg: tokens["--ui-color-surface"]!, minRatio: minContrastRatio },
    { name: `${scheme}.warning-text on surface`, fg: tokens["--ui-color-warning-text"]!, bg: tokens["--ui-color-surface"]!, minRatio: minContrastRatio },
    { name: `${scheme}.danger on surface`, fg: tokens["--ui-color-danger"]!, bg: tokens["--ui-color-surface"]!, minRatio: minContrastRatio },
    { name: `${scheme}.on-danger on danger`, fg: tokens["--ui-color-on-danger"]!, bg: tokens["--ui-color-danger"]!, minRatio: minContrastRatio },
  ];

  const selector =
    input.selector
    ?? (input.themeAttr
      ? `[data-brand="${""}"][data-theme="${input.themeAttr}"]`
      : scheme === "light"
        ? `[data-brand="${""}"]`
        : `[data-brand="${""}"][data-theme="dark"]`);

  return { selector, tokens, pairs };
}

/**
 * Declarative brand theme bridge generator. Accepts 4–5 core colors per scheme,
 * derives the full `--ui-color-*` contract using perceptual `oklab` mixing,
 * emits explicit `color-scheme` declarations (including custom theme names like
 * `daylight`), and validates all concrete semantic pairs against WCAG AA.
 */
export function createBrandThemeCss(options: BrandThemeBridgeOptions): BrandThemeBridgeResult {
  if (!options.brand.trim()) {
    throw new Error("createBrandThemeCss requires a non-empty `brand` name");
  }
  if (!options.light && !options.dark) {
    throw new Error("createBrandThemeCss requires at least one of `light` or `dark` scheme inputs");
  }

  const minRatio = options.minContrastRatio ?? 4.5;
  const layered = options.layered ?? true;
  const brandEscaped = options.brand.trim().replaceAll('"', '\\"');
  const tokensByScheme: Partial<Record<"light" | "dark", Readonly<Record<string, string>>>> = {};
  const resolvedPalettes: Partial<Record<"light" | "dark", BrandResolvedPalette>> = {};
  const allPairs: ContrastPair[] = [];
  const blocks: string[] = [];

  for (const scheme of ["light", "dark"] as const) {
    const input = options[scheme];
    if (!input) continue;
    const built = buildSchemeTokens(scheme, input, minRatio);
    const selector = input.selector
      ? input.selector
      : built.selector.replace('[data-brand=""]', `[data-brand="${brandEscaped}"]`);
    tokensByScheme[scheme] = Object.freeze({ ...built.tokens });
    resolvedPalettes[scheme] = Object.freeze({
      text: built.tokens["--ui-color-text"]!,
      muted: built.tokens["--ui-color-text-muted"]!,
      surface: built.tokens["--ui-color-surface"]!,
      accent: built.tokens["--ui-color-accent"]!,
      onAccent: built.tokens["--ui-color-on-accent"]!,
    });
    allPairs.push(...built.pairs);
    const lines = [
      `  color-scheme: ${scheme};`,
      ...Object.entries(built.tokens).map(([prop, val]) => `  ${prop}: ${val};`),
    ];
    blocks.push(`${selector} {\n${lines.join("\n")}\n}`);
  }

  const contrastIssues = checkContrastPairs(allPairs);
  if (options.strict && contrastIssues.length > 0) {
    const summary = contrastIssues
      .map((i) => `${i.name}: ${i.ratio.toFixed(2)}:1 < ${i.minRatio}:1 (${i.fg} on ${i.bg})`)
      .join("; ");
    throw new Error(`Brand theme "${options.brand}" failed WCAG contrast check: ${summary}`);
  }

  const body = blocks.join("\n\n");
  const css = layered
    ? `@layer awaken.tokens, awaken.base, awaken.components;\n\n@layer awaken.tokens {\n${body
        .split("\n")
        .map((line) => (line ? `  ${line}` : ""))
        .join("\n")}\n}\n`
    : `${body}\n`;

  return {
    css,
    tokensByScheme,
    resolvedPalettes,
    contrastIssues,
    ok: contrastIssues.length === 0,
  };
}
