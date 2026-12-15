export type RgbColor = Readonly<{
  r: number;
  g: number;
  b: number;
}>;

export type ContrastPair = Readonly<{
  name: string;
  fg: string;
  bg: string;
  minRatio?: number;
}>;

export type ContrastIssue = Readonly<{
  name: string;
  fg: string;
  bg: string;
  ratio: number;
  minRatio: number;
}>;

const HEX_SHORT_RE = /^#([0-9a-f]{3})$/i;
const HEX_LONG_RE = /^#([0-9a-f]{6})$/i;
const RGB_COMMA_RE =
  /^rgb\(\s*([+-]?(?:\d+\.?\d*|\.\d+)%?)\s*,\s*([+-]?(?:\d+\.?\d*|\.\d+)%?)\s*,\s*([+-]?(?:\d+\.?\d*|\.\d+)%?)\s*\)$/i;
const RGB_SPACE_RE =
  /^rgb\(\s*([+-]?(?:\d+\.?\d*|\.\d+)%?)\s+([+-]?(?:\d+\.?\d*|\.\d+)%?)\s+([+-]?(?:\d+\.?\d*|\.\d+)%?)\s*\)$/i;
const OKLCH_RE =
  /^oklch\(\s*([+-]?(?:\d+\.?\d*|\.\d+))(%?)\s+([+-]?(?:\d+\.?\d*|\.\d+))\s+([+-]?(?:\d+\.?\d*|\.\d+))(deg|rad|grad|turn)?\s*\)$/i;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function parseRgbChannel(token: string, rawInput: string): number {
  const isPercent = token.endsWith("%");
  const numeric = Number(isPercent ? token.slice(0, -1) : token);
  if (!Number.isFinite(numeric)) {
    throw new Error(`Invalid RGB channel "${token}" in color "${rawInput}"`);
  }
  const scaled = isPercent ? (numeric / 100) * 255 : numeric;
  if (scaled < 0 || scaled > 255) {
    throw new Error(`RGB channel out of range [0, 255] in color "${rawInput}"`);
  }
  return Math.round(scaled);
}

function linearSrgbToSrgb(linear: number): number {
  const clamped = clamp(linear, 0, 1);
  return clamped <= 0.0031308
    ? 12.92 * clamped
    : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

function parseOklch(match: RegExpMatchArray, rawInput: string): RgbColor {
  const rawL = Number(match[1]);
  const isPercent = match[2] === "%";
  const c = Number(match[3]);
  const rawH = Number(match[4]);
  const hUnit = (match[5] ?? "deg").toLowerCase();

  const l = isPercent ? rawL / 100 : rawL;
  if (!Number.isFinite(l) || l < 0 || l > 1 || !Number.isFinite(c) || c < 0 || !Number.isFinite(rawH)) {
    throw new Error(`Invalid OKLCH values in color "${rawInput}"`);
  }

  let hRad: number;
  if (hUnit === "rad") {
    hRad = rawH;
  } else if (hUnit === "turn") {
    hRad = rawH * 2 * Math.PI;
  } else if (hUnit === "grad") {
    hRad = (rawH * Math.PI) / 200;
  } else {
    hRad = (rawH * Math.PI) / 180;
  }

  // OKLCH -> OKLab
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);

  // OKLab -> LMS^(1/3) -> LMS (CSS Color 4 / Björn Ottosson matrix)
  const lPrime = l + 0.3963377774 * a + 0.2158037573 * b;
  const mPrime = l - 0.1055613458 * a - 0.0638541728 * b;
  const sPrime = l - 0.0894841775 * a - 1.291485548 * b;

  const lmsL = lPrime * lPrime * lPrime;
  const lmsM = mPrime * mPrime * mPrime;
  const lmsS = sPrime * sPrime * sPrime;

  // LMS -> linear sRGB
  const linearR = +4.0767416621 * lmsL - 3.3077115913 * lmsM + 0.2309699292 * lmsS;
  const linearG = -1.2684380046 * lmsL + 2.6097574011 * lmsM - 0.3413193965 * lmsS;
  const linearB = -0.0041960863 * lmsL - 0.7034186147 * lmsM + 1.707614701 * lmsS;

  return {
    r: Math.round(linearSrgbToSrgb(linearR) * 255),
    g: Math.round(linearSrgbToSrgb(linearG) * 255),
    b: Math.round(linearSrgbToSrgb(linearB) * 255),
  };
}

/**
 * Parse `#rgb`, `#rrggbb`, `rgb(r g b)`, `rgb(r, g, b)`, `oklch(L% C H)`, or
 * `oklch(L C H)` into gamut-clamped 8-bit sRGB channels.
 */
export function parseColor(input: string): RgbColor {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error(`Unsupported or invalid color: "${input}"`);
  }

  const shortHex = trimmed.match(HEX_SHORT_RE);
  if (shortHex?.[1]) {
    const hex = shortHex[1];
    return {
      r: Number.parseInt(hex[0]! + hex[0]!, 16),
      g: Number.parseInt(hex[1]! + hex[1]!, 16),
      b: Number.parseInt(hex[2]! + hex[2]!, 16),
    };
  }

  const longHex = trimmed.match(HEX_LONG_RE);
  if (longHex?.[1]) {
    const hex = longHex[1];
    return {
      r: Number.parseInt(hex.slice(0, 2), 16),
      g: Number.parseInt(hex.slice(2, 4), 16),
      b: Number.parseInt(hex.slice(4, 6), 16),
    };
  }

  const rgbMatch = trimmed.match(RGB_COMMA_RE) ?? trimmed.match(RGB_SPACE_RE);
  if (rgbMatch) {
    return {
      r: parseRgbChannel(rgbMatch[1]!, input),
      g: parseRgbChannel(rgbMatch[2]!, input),
      b: parseRgbChannel(rgbMatch[3]!, input),
    };
  }

  const oklchMatch = trimmed.match(OKLCH_RE);
  if (oklchMatch) {
    return parseOklch(oklchMatch, input);
  }

  throw new Error(`Unsupported or invalid color: "${input}"`);
}

function srgbChannelToLinear(channel255: number): number {
  const s = channel255 / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/** Compute WCAG 2.2 relative luminance in `[0, 1]`. */
export function relativeLuminance(color: RgbColor): number {
  return (
    0.2126 * srgbChannelToLinear(color.r) +
    0.7152 * srgbChannelToLinear(color.g) +
    0.0722 * srgbChannelToLinear(color.b)
  );
}

/** Compute WCAG 2.2 contrast ratio `(L1 + 0.05) / (L2 + 0.05)` in `[1, 21]`. */
export function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(parseColor(fg));
  const l2 = relativeLuminance(parseColor(bg));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Check a list of foreground/background pairs against WCAG minimum contrast
 * ratios (defaults to `4.5` for normal text). Returns every failing pair.
 */
export function checkContrastPairs(
  pairs: readonly ContrastPair[],
): readonly ContrastIssue[] {
  const issues: ContrastIssue[] = [];
  for (const pair of pairs) {
    const minRatio = pair.minRatio ?? 4.5;
    const ratio = contrastRatio(pair.fg, pair.bg);
    if (ratio < minRatio) {
      issues.push({
        name: pair.name,
        fg: pair.fg,
        bg: pair.bg,
        ratio,
        minRatio,
      });
    }
  }
  return issues;
}
