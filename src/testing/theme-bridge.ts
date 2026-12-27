export type BrandThemeBridgeParityReason =
  | "missing_scheme_block"
  | "missing_property"
  | "mismatched_value";

export interface BrandThemeBridgeShape {
  readonly tokensByScheme: Readonly<
    Partial<Record<"light" | "dark", Readonly<Record<string, string>>>>
  >;
}

export interface BrandThemeBridgeParityIssue {
  readonly scheme: "light" | "dark";
  readonly property: string;
  readonly expected: string;
  readonly actual?: string | undefined;
  readonly reason: BrandThemeBridgeParityReason;
}

export interface BrandThemeBridgeParityOptions {
  /** Semantic `--ui-*` properties verified per scheme. Defaults to core foreground/surface/accent contrast tokens. */
  readonly properties?: readonly string[] | undefined;
}

const DEFAULT_PARITY_PROPERTIES = [
  "--ui-color-on-accent",
  "--ui-color-accent",
  "--ui-color-text",
  "--ui-color-surface",
] as const;

const DECL_RE = /(--[A-Za-z0-9_-]+)\s*:\s*([^;{}]+?)\s*(?:;|$)/g;
const COLOR_SCHEME_RE = /\bcolor-scheme\s*:\s*(light|dark)\b/i;
const SINGLE_VAR_RE = /^var\(\s*(--[A-Za-z0-9_-]+)(?:\s*,\s*[^)]+)?\)$/;

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function parseSchemeBlocks(css: string): Record<"light" | "dark", Map<string, string> | null> {
  const cleaned = stripCssComments(css);
  const result: Record<"light" | "dark", Map<string, string> | null> = {
    light: null,
    dark: null,
  };
  const blockRe = /[^{}]+\{([^{}]+)\}/g;
  for (const match of cleaned.matchAll(blockRe)) {
    const body = match[1];
    if (!body) continue;
    const schemeMatch = COLOR_SCHEME_RE.exec(body);
    if (!schemeMatch?.[1]) continue;
    const scheme = schemeMatch[1].toLowerCase() as "light" | "dark";
    const map = result[scheme] ?? new Map<string, string>();
    for (const decl of body.matchAll(DECL_RE)) {
      if (decl[1] && decl[2]) {
        map.set(decl[1].trim(), decl[2].trim());
      }
    }
    result[scheme] = map;
  }
  return result;
}

function resolvePropValue(
  prop: string,
  schemeProps: ReadonlyMap<string, string>,
  fallbackProps: ReadonlyMap<string, string> | null,
): string | undefined {
  let raw = schemeProps.get(prop) ?? fallbackProps?.get(prop);
  const visited = new Set<string>([prop]);
  for (let depth = 0; depth < 6 && raw; depth += 1) {
    const varMatch = SINGLE_VAR_RE.exec(raw.trim());
    if (!varMatch?.[1]) break;
    const ref = varMatch[1];
    if (visited.has(ref)) break;
    visited.add(ref);
    const resolved = schemeProps.get(ref) ?? fallbackProps?.get(ref);
    if (!resolved) break;
    raw = resolved;
  }
  return raw?.trim().toLowerCase();
}

/**
 * Verify that a product's static theme-bridge stylesheet stays in parity with
 * the WCAG-checked output of `createBrandThemeCss` across light and dark
 * schemes (resolving single-variable `var(--*)` indirections cleanly).
 */
export function checkBrandThemeBridgeParity(
  css: string,
  bridge: BrandThemeBridgeShape,
  options: BrandThemeBridgeParityOptions = {},
): readonly BrandThemeBridgeParityIssue[] {
  const props = options.properties ?? DEFAULT_PARITY_PROPERTIES;
  const blocks = parseSchemeBlocks(css);
  const issues: BrandThemeBridgeParityIssue[] = [];

  for (const scheme of ["light", "dark"] as const) {
    const expectedTokens = bridge.tokensByScheme[scheme];
    if (!expectedTokens) continue;
    const schemeMap = blocks[scheme];
    if (!schemeMap) {
      issues.push({
        scheme,
        property: "color-scheme",
        expected: scheme,
        reason: "missing_scheme_block",
      });
      continue;
    }
    // In a dark-default stylesheet, light overrides may inherit `--ui-* -> var(--brand-*)` mappings
    // from the dark/root block while overriding `--brand-*` values; resolve against schemeMap first.
    const otherScheme = scheme === "light" ? blocks.dark : blocks.light;
    for (const prop of props) {
      const expected = expectedTokens[prop]?.trim().toLowerCase();
      if (!expected) continue;
      const actual = resolvePropValue(prop, schemeMap, otherScheme);
      if (!actual) {
        issues.push({
          scheme,
          property: prop,
          expected,
          reason: "missing_property",
        });
      } else if (actual !== expected) {
        issues.push({
          scheme,
          property: prop,
          expected,
          actual,
          reason: "mismatched_value",
        });
      }
    }
  }

  return issues;
}
