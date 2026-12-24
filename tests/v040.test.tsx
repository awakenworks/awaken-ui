import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChatComposer } from "../src/ai/composer.js";
import { createBrandThemeCss } from "../src/brand/tokens.js";
import { useUiAppearance } from "../src/core/overlays/appearance-menu.js";
import { buildPaletteContrastPairs, checkContrastPairs } from "../src/testing/index.js";

const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function AppearanceHarness() {
  const { theme, setTheme } = useUiAppearance({
    defaultTheme: "light",
    themeAttrMap: { light: "daylight", dark: "night" },
  });
  return (
    <div>
      <span data-testid="current-theme">{theme}</span>
      <button type="button" onClick={() => setTheme("dark")}>
        to-dark
      </button>
    </div>
  );
}

describe("v0.40.0 doctor custom-theme aggregation, themeAttrMap, trailingActions, and resolvedPalettes", () => {
  it("aggregates custom data-theme color-scheme declarations across sibling CSS files without false positives", async () => {
    const doctorPath = resolve(pkgRoot, "scripts/doctor.mjs");
    const { runDoctor } = await import(doctorPath);
    const dir = mkdtempSync(join(tmpdir(), "awaken-ui-doctor-v040-"));
    try {
      writeFileSync(
        join(dir, "main.tsx"),
        [
          'import "@awaken/ui/styles/family.css";',
          'import { AwakenUiProvider } from "@awaken/ui/core";',
          'export const App = () => <AwakenUiProvider><div data-brand="field" data-theme="daylight" /></AwakenUiProvider>;',
        ].join("\n"),
      );
      writeFileSync(
        join(dir, "theme-bridge.css"),
        '[data-brand="field"][data-theme="daylight"] {\n  color-scheme: light;\n  --ui-color-surface: #ffffff;\n}\n',
      );
      writeFileSync(
        join(dir, "legacy.css"),
        '[data-theme="daylight"] .card {\n  background: #ffffff;\n}\n[data-theme="daylight"] .badge {\n  color: #1f2328;\n}\n',
      );
      const clean = runDoctor([dir], { strict: true });
      expect(clean.warnings.filter((w: { code: string }) => w.code === "custom-theme-missing-color-scheme")).toEqual([]);
      expect(clean.ok).toBe(true);

      // Missing color-scheme anywhere emits exactly 1 deduplicated warning for the custom theme
      writeFileSync(join(dir, "theme-bridge.css"), '[data-theme="daylight"] .root { color: #111; }\n');
      const missing = runDoctor([dir], { strict: true });
      const schemeWarnings = missing.warnings.filter(
        (w: { code: string }) => w.code === "custom-theme-missing-color-scheme",
      );
      expect(schemeWarnings).toHaveLength(1);
      expect(missing.ok).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("supports custom themeAttrMap in useUiAppearance", () => {
    delete document.documentElement.dataset.theme;
    render(<AppearanceHarness />);
    expect(document.documentElement.dataset.theme).toBe("daylight");
    act(() => {
      screen.getByText("to-dark").click();
    });
    expect(document.documentElement.dataset.theme).toBe("night");
    delete document.documentElement.dataset.theme;
  });

  it("renders trailingActions inside ChatComposer action cluster", () => {
    render(
      <ChatComposer
        value="hello"
        onChange={() => undefined}
        onSubmit={() => undefined}
        placeholder="Ask"
        ariaLabel="Chat input"
        sendLabel="Send"
        trailingActions={<button type="button" data-testid="custom-voice-btn">Voice</button>}
        testIds={{ input: "chat-in", send: "chat-send" }}
      />,
    );
    expect(screen.getByTestId("custom-voice-btn")).toBeInTheDocument();
    expect(screen.getByTestId("chat-send")).toBeInTheDocument();
  });

  it("returns resolvedPalettes from createBrandThemeCss compatible with buildPaletteContrastPairs", () => {
    const bridge = createBrandThemeCss({
      brand: "field",
      strict: true,
      dark: {
        canvas: "#0e1116",
        surface: "#161b22",
        text: "#e6edf3",
        muted: "#8b949e",
        accent: "#2f81f7",
      },
      light: {
        themeAttr: "daylight",
        canvas: "#f6f8fa",
        surface: "#ffffff",
        text: "#1f2328",
        muted: "#475569",
        accent: "#0969da",
      },
    });
    expect(bridge.resolvedPalettes.dark?.onAccent).toBe("#111418");
    expect(bridge.resolvedPalettes.light?.onAccent).toBe("#ffffff");
    const pairs = [
      ...buildPaletteContrastPairs(bridge.resolvedPalettes.dark!, "dark"),
      ...buildPaletteContrastPairs(bridge.resolvedPalettes.light!, "daylight"),
    ];
    expect(checkContrastPairs(pairs)).toEqual([]);
  });
});
