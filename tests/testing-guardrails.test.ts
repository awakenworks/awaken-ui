import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FAMILY_PALETTES, createBrandThemeCss } from "../src/brand/tokens.js";
import { brandThemeBridgePlugin } from "../src/brand/vite.js";
import {
  checkBrandThemeBridgeParity,
  checkContrastPairs,
  checkFileLineLimits,
  checkReducedMotion,
  checkTokenUsage,
  contrastRatio,
  extractCssCustomProperties,
  extractVarReferences,
  loadContractTokens,
  parseColor,
} from "../src/testing/index.js";

describe("@awaken/ui/testing — contrast guardrails", () => {
  it("computes exact 21:1 contrast for black and white across hex and rgb formats", () => {
    expect(contrastRatio("#000", "#fff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("rgb(0 0 0)", "rgb(255, 255, 255)")).toBeCloseTo(21, 5);
    expect(contrastRatio("rgb(0%, 0%, 0%)", "rgb(100% 100% 100%)")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
  });

  it("distinguishes WCAG AA 4.5:1 vs 3.0:1 thresholds on mid-gray pairs", () => {
    const passing45 = contrastRatio("#767676", "#ffffff");
    const failing45 = contrastRatio("#777777", "#ffffff");
    expect(passing45).toBeGreaterThanOrEqual(4.5);
    expect(failing45).toBeLessThan(4.5);
    expect(failing45).toBeGreaterThanOrEqual(3.0);

    expect(
      checkContrastPairs([
        { name: "aa-normal-pass", fg: "#767676", bg: "#ffffff" },
        { name: "aa-large-pass", fg: "#777777", bg: "#ffffff", minRatio: 3.0 },
        { name: "aa-normal-fail", fg: "#777777", bg: "#ffffff", minRatio: 4.5 },
      ]),
    ).toEqual([
      expect.objectContaining({
        name: "aa-normal-fail",
        fg: "#777777",
        bg: "#ffffff",
        minRatio: 4.5,
      }),
    ]);
  });

  it("converts OKLCH light and dark family.css token pairs accurately", () => {
    expect(parseColor("oklch(0% 0 0)")).toEqual({ r: 0, g: 0, b: 0 });
    expect(parseColor("oklch(100% 0 0)")).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseColor("oklch(0.18 0.02 260)")).toEqual(parseColor("oklch(18% 0.02 260)"));

    // Real Awaken family.css OKLCH light & dark token pairs
    const familyPairs = [
      { name: "light-text-on-bg", fg: "oklch(18% 0.02 260)", bg: "oklch(99.2% 0.003 80)" },
      { name: "light-muted-on-surface", fg: "oklch(48% 0.01 260)", bg: "#ffffff" },
      { name: "dark-text-on-bg", fg: "oklch(94% 0 0)", bg: "oklch(14.5% 0 0)" },
      { name: "dark-text-on-surface", fg: "oklch(94% 0 0)", bg: "oklch(18.5% 0 0)" },
      { name: "dark-muted-on-surface", fg: "oklch(68% 0 0)", bg: "oklch(18.5% 0 0)" },
    ];
    expect(checkContrastPairs(familyPairs)).toEqual([]);

    const lowContrast = checkContrastPairs([
      { name: "low-contrast-oklch", fg: "oklch(75% 0.01 80)", bg: "oklch(95% 0.005 80)" },
    ]);
    expect(lowContrast).toHaveLength(1);
    expect(lowContrast[0]?.ratio).toBeLessThan(4.5);
  });

  it("parses uppercase hex, case-insensitive OKLCH, and whitespace variations", () => {
    expect(parseColor("  #FFF  ")).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseColor("#AABBCC")).toEqual({ r: 170, g: 187, b: 204 });
    expect(parseColor("  OKLCH( 50%   0.1   240 ) ")).toEqual(parseColor("oklch(50% 0.1 240)"));
    expect(parseColor("RGB( 12 ,  34 ,  56 )")).toEqual({ r: 12, g: 34, b: 56 });
  });

  it("throws descriptive errors on malformed or out-of-range color inputs", () => {
    for (const bad of ["", "rebeccapurple", "#12", "#12345g", "rgb(300, 0, 0)", "oklch(150% 0.1 200)"]) {
      expect(() => parseColor(bad)).toThrow();
    }
  });

  it("maintains WCAG AA >= 4.5:1 contrast across all 6 Awaken brand palettes in both light and dark schemes", () => {
    const pairs: Array<{ name: string; fg: string; bg: string }> = [];
    for (const [brand, schemes] of Object.entries(FAMILY_PALETTES)) {
      for (const [scheme, palette] of Object.entries(schemes)) {
        for (const key of ["text", "strong", "muted", "accent", "success", "warning", "danger", "decision", "info"] as const) {
          pairs.push({ name: `${brand}.${scheme}.${key} on surface`, fg: palette[key], bg: palette.surface });
        }
        pairs.push({ name: `${brand}.${scheme}.onAccent on accent`, fg: palette.onAccent, bg: palette.accent });
        pairs.push({ name: `${brand}.${scheme}.onDanger on danger`, fg: palette.onDanger, bg: palette.danger });
      }
    }
    expect(pairs.length).toBe(132);
    expect(checkContrastPairs(pairs)).toEqual([]);
  });
});

describe("@awaken/ui/testing — token & boundary guardrails", () => {
  it("loads contract tokens and detects undefined var(--*) references and raw hex", () => {
    const contractTokens = loadContractTokens();
    expect(contractTokens.has("--ui-color-surface")).toBe(true);
    expect(contractTokens.has("--ui-ease-detent")).toBe(true);

    const callerTokens = extractCssCustomProperties(`
      /* --commented-only: #ff0000; */
      :root {
        --app-header-h: 56px;
      }
    `);
    expect(callerTokens.has("--app-header-h")).toBe(true);
    expect(callerTokens.has("--commented-only")).toBe(false);

    const definedTokens = new Set([...contractTokens, ...callerTokens]);
    const issues = checkTokenUsage({
      files: [
        {
          path: "src/components/panel.css",
          content: [
            "/* var(--ignored-comment-token) #112233 */",
            ".panel {",
            "  background: var(--ui-color-surface);",
            "  height: var(--app-header-h);",
            "  border-color: var(--accent-soft);",
            "  color: var(--bg);",
            "  outline-color: #ff00aa;",
            "}",
          ].join("\n"),
        },
        {
          path: "src/styles/tokens.css",
          content: ":root { --app-brand: #123456; }\n",
        },
        {
          path: "src/components/widget.tsx",
          content: [
            "// var(--ignored-line-comment)",
            "export const style = { color: 'var(--ui-color-text)', borderColor: '#abcdef' };",
          ].join("\n"),
        },
      ],
      definedTokens,
      disallowRawHexInExtensions: [".css", ".tsx"],
      allowedRawColorFiles: [/tokens\.css$/],
    });

    expect(issues).toEqual([
      { file: "src/components/panel.css", kind: "undefined_token", value: "--accent-soft", line: 5 },
      { file: "src/components/panel.css", kind: "undefined_token", value: "--bg", line: 6 },
      { file: "src/components/panel.css", kind: "raw_hex", value: "#ff00aa", line: 7 },
      { file: "src/components/widget.tsx", kind: "raw_hex", value: "#abcdef", line: 2 },
    ]);
  });

  it("extracts nested var references and calc() multi-var expressions while ignoring comments", () => {
    const refs = extractVarReferences(`
      /* var(--from-block-comment) */
      // var(--from-line-comment)
      const css = "color: var(--ui-color-text, var(--fallback-token)); width: calc(var(--a) + var(--b));";
    `);
    expect(refs).toEqual(["--ui-color-text", "--fallback-token", "--a", "--b"]);
  });

  it("ignores URL fragments and CSS ID selectors while still flagging real hex colors", () => {
    const issues = checkTokenUsage({
      files: [
        {
          path: "src/components/nav.tsx",
          content: [
            'export const link = <a href="#cafe">Jump</a>;',
            'export const icon = <svg><path fill="url(#bed)" /></svg>;',
            "export const style = { borderColor: '#abcdef' };",
          ].join("\n"),
        },
        {
          path: "src/components/nav.css",
          content: [
            "#bed { color: inherit; }",
            "#cafe:hover { background: url(#bed); }",
            ".real { color: #bed; }",
          ].join("\n"),
        },
      ],
      definedTokens: [],
      disallowRawHexInExtensions: [".css", ".tsx"],
    });

    expect(issues).toEqual([
      { file: "src/components/nav.tsx", kind: "raw_hex", value: "#abcdef", line: 3 },
      { file: "src/components/nav.css", kind: "raw_hex", value: "#bed", line: 3 },
    ]);
  });

  it("respects allowedPrefixes and supports reading real files from disk", () => {
    const dir = mkdtempSync(join(tmpdir(), "awaken-ui-testing-"));
    try {
      const file = join(dir, "sample.css");
      writeFileSync(file, ".x { color: var(--product-fg); background: var(--unknown); }\n", "utf8");
      const issues = checkTokenUsage({
        files: [file],
        definedTokens: [],
        allowedPrefixes: ["--product-"],
      });
      expect(issues).toEqual([
        { file, kind: "undefined_token", value: "--unknown", line: 1 },
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("@awaken/ui/testing — reduced motion & file line limits", () => {
  it("enforces reduced-motion media guards only when animations or keyframes exist", () => {
    expect(
      checkReducedMotion({
        cssFiles: [
          { path: "static.css", content: ".card { color: var(--ui-color-text); }\n" },
        ],
      }),
    ).toEqual([]);

    expect(
      checkReducedMotion({
        cssFiles: [
          { path: "spin.css", content: "@keyframes spin { to { transform: rotate(360deg); } }\n" },
          { path: "motion.css", content: "@media (prefers-reduced-motion: reduce) { * { animation: none; } }\n" },
        ],
      }),
    ).toEqual([]);

    expect(
      checkReducedMotion({
        cssFiles: [
          {
            path: "spin.css",
            content: "@keyframes spin { to { transform: rotate(360deg); } }\n.a { animation: spin 1s linear infinite; }\n",
          },
          { path: "static.css", content: ".b { color: inherit; animation: none; }\n" },
        ],
      }),
    ).toEqual([
      {
        file: "spin.css",
        reason: "missing_reduced_motion_guard",
        triggers: ["@keyframes", "animation:"],
      },
    ]);
    expect(
      checkReducedMotion({
        cssFiles: [
          {
            path: "spin.css",
            content: [
              "/* @media (prefers-reduced-motion: reduce) { * { animation: none; } } */",
              "@keyframes spin { to { transform: rotate(360deg); } }",
            ].join("\n"),
          },
        ],
      }),
    ).toEqual([
      {
        file: "spin.css",
        reason: "missing_reduced_motion_guard",
        triggers: ["@keyframes"],
      },
    ]);
  });

  it("enforces file line limits, exemption caps, flags stale exemptions, and handles empty and CRLF files", () => {
    const lines = (n: number) => Array.from({ length: n }, (_, i) => `line ${i + 1}`).join("\n") + "\n";

    const issues = checkFileLineLimits({
      maxLines: 100,
      exemptions: {
        "src/legacy-ok.ts": 150,
        "src/legacy-grew.ts": 150,
        "src/legacy-shrunk.ts": 150,
      },
      files: [
        { path: "src/empty.ts", content: "" },
        { path: "src/crlf-exact.ts", content: "a\r\nb\r\nc\r\n" },
        { path: "src/crlf-over.ts", content: Array.from({ length: 101 }, (_, i) => `l${i}`).join("\r\n") + "\r\n" },
        { path: "src/clean.ts", content: lines(80) },
        { path: "src/over.ts", content: lines(120) },
        { path: "src/legacy-ok.ts", content: lines(140) },
        { path: "src/legacy-grew.ts", content: lines(155) },
        { path: "src/legacy-shrunk.ts", content: lines(95) },
      ],
    });

    expect(issues).toEqual([
      { file: "src/crlf-over.ts", kind: "exceeds_limit", lines: 101, limit: 100 },
      { file: "src/over.ts", kind: "exceeds_limit", lines: 120, limit: 100 },
      { file: "src/legacy-grew.ts", kind: "exceeds_exemption", lines: 155, limit: 150 },
      { file: "src/legacy-shrunk.ts", kind: "stale_exemption", lines: 95, limit: 100 },
    ]);

    expect(
      checkFileLineLimits({
        maxLines: 0,
        files: [{ path: "src/empty.ts", content: "" }],
      }),
    ).toEqual([]);
  });

  it("emits valid motion easing and millisecond durations in generated src/styles/family.css", () => {
    const familyCss = readFileSync(join(process.cwd(), "src/styles/family.css"), "utf8");
    expect(familyCss).not.toContain("undefined");
    expect(familyCss).toContain("--aw-ease-detent: cubic-bezier(0.22, 1, 0.36, 1);");
    expect(familyCss).toContain("--aw-dur-micro: 160ms;");
    expect(familyCss).toContain("--aw-dur-panel: 240ms;");
    expect(familyCss).toContain("--aw-dur-reveal: 500ms;");
  });

  it("detects inline numeric zIndex in TSX when disallowRawZIndexInExtensions is enabled", () => {
    const issues = checkTokenUsage({
      definedTokens: loadContractTokens(),
      disallowRawZIndexInExtensions: [".tsx"],
      files: [
        {
          path: "src/Modal.tsx",
          content: [
            "const a = { zIndex: 0 };",
            "const b = { zIndex: 1 };",
            "const c = { zIndex: -1 };",
            "const d = { zIndex: 9999 };",
            "const e = { zIndex: 'var(--ui-z-modal)' };",
          ].join("\n"),
        },
      ],
    });
    expect(issues).toEqual([
      { file: "src/Modal.tsx", kind: "raw_z_index", value: "zIndex: 9999", line: 4 },
    ]);
  });

  it("serves WCAG-checked CSS from brandThemeBridgePlugin and detects static bridge drift via checkBrandThemeBridgeParity", () => {
    const bridgeOptions = {
      brand: "sample",
      strict: true,
      dark: { canvas: "#080a0d", surface: "#0f1217", text: "#f3f5f8", accent: "#dce3ec" },
      light: { themeAttr: "daylight", canvas: "#f6f8fa", surface: "#ffffff", text: "#1f2328", accent: "#0969da" },
    } as const;
    const bridge = createBrandThemeCss(bridgeOptions);
    const plugin = brandThemeBridgePlugin(bridgeOptions);
    const resolved = plugin.resolveId("virtual:awaken-brand-theme.css");
    expect(resolved).toBe("\0virtual:awaken-brand-theme.css");
    expect(plugin.resolveId("other.css")).toBeUndefined();
    const css = plugin.load(resolved!);
    expect(css).toBe(bridge.css);
    expect(checkBrandThemeBridgeParity(css!, bridge)).toEqual([]);

    // Static bridge that forgets to override --ui-color-on-accent in light mode is caught
    const driftedCss = `
      :root {
        color-scheme: dark;
        --brand-surface: #0f1217;
        --brand-text: #f3f5f8;
        --brand-accent: #dce3ec;
        --ui-color-surface: var(--brand-surface);
        --ui-color-text: var(--brand-text);
        --ui-color-accent: var(--brand-accent);
        --ui-color-on-accent: #111418;
      }
      :root[data-theme="daylight"] {
        color-scheme: light;
        --brand-surface: #ffffff;
        --brand-text: #1f2328;
        --brand-accent: #0969da;
      }
    `;
    expect(checkBrandThemeBridgeParity(driftedCss, bridge)).toEqual([
      {
        scheme: "light",
        property: "--ui-color-on-accent",
        expected: "#ffffff",
        actual: "#111418",
        reason: "mismatched_value",
      },
    ]);
  });
});
