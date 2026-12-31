import { readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../src/styles");
const aggregate = readFileSync(resolve(root, "components.css"), "utf8");
const core = readFileSync(resolve(root, "components-core.css"), "utf8");
const overlays = readFileSync(resolve(root, "components-overlays.css"), "utf8");
const chat = readFileSync(resolve(root, "components-chat.css"), "utf8");
const forms = `${readFileSync(resolve(root, "components-forms.css"), "utf8")}\n${readFileSync(resolve(root, "components-data.css"), "utf8")}`;
const layout = readFileSync(resolve(root, "components-layout-navigation.css"), "utf8");

function cssBlockDepth(source: string): { minimum: number; final: number } {
  const structural = source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "");
  let depth = 0;
  let minimum = 0;
  for (const token of structural) {
    if (token === "{") depth += 1;
    else if (token === "}") depth -= 1;
    minimum = Math.min(minimum, depth);
  }
  return { minimum, final: depth };
}

describe("shared browser styling", () => {
  it("does not confuse neutral block tone with compact loading-row layout", () => {
    // S1 EmptyState neutral tone -> original stacked grid; S2 LoadingRow's
    // existing status role -> compact flex. Tone alone cannot choose row layout.
    // Browser geometry separately crosses token/viewport/direction and actions.
    expect(layout).toMatch(/\.ui-state--neutral\[role="status"\]\s*\{/);
    expect(layout).not.toMatch(/\.ui-state--neutral\s*\{/);
    expect(layout).toMatch(/\.ui-state h2,\s*\.ui-state p\s*\{[^}]*overflow-wrap:\s*anywhere/s);
  });
  // Cause/effect: consumers import one stylesheet; every shared recipe must be
  // reachable once in cascade order, including icon layout before controls.
  it("keeps the public component stylesheet as the single ordered entry point", () => {
    expect(aggregate.trim().split(/\r?\n/)).toEqual([
      "@layer awaken.tokens, awaken.base, awaken.components;",
      '@import "./icons.css";',
      '@import "./components-core.css";',
      '@import "./components-overlays.css";',
      '@import "./components-menu.css";',
      '@import "./components-feedback-identity.css";',
      '@import "./components-chat.css";',
      '@import "./components-forms.css";',
      '@import "./components-data.css";',
      '@import "./components-combobox.css";',
      '@import "./components-pickers.css";',
      '@import "./components-layout-navigation.css";',
      '@import "./components-workbench.css";',
      '@import "./components-canvas.css";',
      '@import "./components-glassbox.css";',
      '@import "./components-diff.css";',
      '@import "./components-suite.css";',
    ]);
  });

  it("stabilizes layout only for primary vertical scroll regions", () => {
    expect(core).toMatch(/\.ui-data-grid__scroll\s*\{[^}]*scrollbar-gutter:\s*stable/s);
    expect(overlays).toMatch(/\.ui-dialog__body\s*\{[^}]*scrollbar-gutter:\s*stable/s);
    expect(chat).toMatch(/\.ui-chat-list__viewport\s*\{[^}]*scrollbar-gutter:\s*stable/s);
    expect(`${core}\n${overlays}\n${chat}\n${forms}`).not.toContain("scrollbar-width:");
    expect(`${core}\n${overlays}\n${chat}\n${forms}`).not.toContain("::-webkit-scrollbar");
  });

  it("contains Markdown tables inside narrow chat bubbles without replacing table semantics", () => {
    // T1 model returns a GFM table with long field names/values + narrow
    // bubble -> table keeps native display, uses the bubble width and wraps
    // cells; T2 ordinary prose/code and application DataTable stay on their
    // existing recipes. Browser geometry is verified in a consuming product.
    expect(forms).toMatch(/\.ui-chat-markdown table\s*\{[^}]*inline-size:\s*100%;[^}]*max-inline-size:\s*100%;[^}]*table-layout:\s*fixed/s);
    expect(forms).toMatch(/\.ui-chat-markdown :is\(th, td\)\s*\{[^}]*overflow-wrap:\s*anywhere/s);
    expect(forms).not.toMatch(/\.ui-chat-markdown table\s*\{[^}]*display\s*:/s);
  });

  it("contains long tool badges without scrolling the whole conversation sideways", () => {
    // B1 external identity badge + narrow chat -> second row with wrap and
    // bounded width; B2 no badge -> empty lane hidden; action/status remain
    // in the original button, preserving keyboard and approval semantics.
    expect(chat).toMatch(/\.ui-chat-tool__header\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*auto minmax\(0, 1fr\) auto auto/s);
    for (const [part, column] of [["icon", 1], ["name", 2], ["status", 3], ["chevron", 4]] as const) {
      expect(chat).toMatch(new RegExp(`\\.ui-chat-tool__${part}\\s*\\{[^}]*grid-column:\\s*${column};\\s*grid-row:\\s*1`));
    }
    expect(chat).toMatch(/\.ui-chat-tool__badges\s*\{[^}]*grid-column:\s*1 \/ -1;[^}]*flex-wrap:\s*wrap/s);
    expect(chat).toMatch(/\.ui-chat-tool__badges\s*\{[^}]*grid-row:\s*2/s);
    expect(chat).toMatch(/\.ui-chat-tool__badges:empty\s*\{\s*display:\s*none/s);
    expect(chat).toMatch(/\.ui-chat-tool__badges \.ui-status-pill\s*\{[^}]*max-inline-size:\s*100%;[^}]*white-space:\s*normal/s);
  });

  it("themes native fields without replacing their platform behavior", () => {
    // DT-FIELD: readonly text input/textarea -> canvas; enabled select ->
    // surface even though CSS :read-only matches native selects; disabled
    // controls -> existing disabled recipe. Browser cases own computed colors.
    expect(forms).toMatch(/\.ui-input::placeholder\s*\{[^}]*var\(--ui-color-text-muted\)/s);
    expect(forms).toMatch(/\.ui-input:disabled\s*\{[^}]*cursor:\s*not-allowed/s);
    expect(forms).toMatch(/input\.ui-input:read-only:not\(:disabled\),\s*textarea\.ui-input:read-only:not\(:disabled\)\s*\{/);
    expect(forms).not.toMatch(/^\.ui-input:read-only/m);
    expect(forms).toMatch(/input\[type="checkbox"\][^{]*\{[^}]*accent-color:\s*var\(--ui-color-accent\)/s);
  });

  it("publishes syntactically balanced component and motion styles", () => {
    // Cause/effect: an unmatched close brace is copied unchanged by the UI
    // build but rejected by every consumer PostCSS pipeline. Every published
    // stylesheet must therefore stay non-negative and close at zero.
    const checked = readdirSync(root).filter(
      (name) => (name.startsWith("components") || name.startsWith("motion")) && name.endsWith(".css"),
    );
    for (const file of checked) {
      expect(cssBlockDepth(readFileSync(resolve(root, file), "utf8")), file)
        .toEqual({ minimum: 0, final: 0 });
    }
  });
});

// Cause/effect: any component token without a contract declaration computes to
// an invalid value in a consumer with only contract.css. Exhaustive reference
// coverage is the smallest sufficient design (no interacting runtime states).
it("declares every shared recipe token or documents its local fallback", () => {
  const contract = readFileSync(resolve(root, "contract.css"), "utf8");
  const defined = new Set([...contract.matchAll(/(--ui-[\w-]+)\s*:/g)].map((match) => match[1]));
  const sources = readdirSync(root).filter(
    (file) => (file.startsWith("components") || file.startsWith("motion")) && file.endsWith(".css"),
  );
  const missing = sources.flatMap((file) => [...readFileSync(resolve(root, file), "utf8").matchAll(/var\((--ui-[\w-]+)\s*\)/g)]
    .map((match) => match[1]).filter((name) => !defined.has(name)));
  expect([...new Set(missing)]).toEqual([]);
});
