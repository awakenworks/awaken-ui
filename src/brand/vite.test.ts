import { describe, expect, it } from "vitest";
import { HEADLESS_CHUNK_PACKAGE_PREFIXES } from "../internal/headless/chunk-packages.js";
import {
  assertNoCircularChunksPlugin,
  classifyAwakenUiChunk,
  createAwakenUiCodeSplitting,
  findCircularChunkCycles,
} from "./vite.js";

describe("@awaken/ui/brand/vite chunk guard", () => {
  it("classifies react, @awaken/ui core, @awaken/ui/ai + markdown runtimes, lucide, and custom options", () => {
    expect(classifyAwakenUiChunk("/app/node_modules/react/index.js")).toBe("vendor-react");
    expect(classifyAwakenUiChunk("/app/node_modules/.pnpm/@awaken+ui@0.30.0/node_modules/@awaken/ui/dist/core/index.js")).toBe("vendor-awaken-ui");
    expect(classifyAwakenUiChunk(`/app/node_modules/${HEADLESS_CHUNK_PACKAGE_PREFIXES[0]}react/dialog/index.js`)).toBe("vendor-awaken-ui");
    expect(classifyAwakenUiChunk("/app/node_modules/.pnpm/@floating-ui+react@0.27.0/node_modules/@floating-ui/react/dist/index.mjs")).toBe("vendor-awaken-ui");
    expect(classifyAwakenUiChunk("/app/node_modules/tabbable/dist/index.esm.js")).toBe("vendor-awaken-ui");
    expect(classifyAwakenUiChunk("/app/node_modules/use-sync-external-store/shim/index.js")).toBe("vendor-awaken-ui");
    expect(classifyAwakenUiChunk("/app/node_modules/.pnpm/@awaken+ui@0.40.0/node_modules/@awaken/ui/dist/ai/index.js")).toBe("vendor-awaken-ui-ai");
    expect(classifyAwakenUiChunk("/app/node_modules/marked/lib/marked.esm.js")).toBe("vendor-awaken-ui-ai");
    expect(classifyAwakenUiChunk("/app/node_modules/dompurify/dist/purify.es.mjs")).toBe("vendor-awaken-ui-ai");
    expect(classifyAwakenUiChunk("/app/node_modules/marked/lib/marked.esm.js", { splitAiChunk: false })).toBe("vendor-awaken-ui");
    expect(
      classifyAwakenUiChunk("/app/node_modules/@awaken/ui/dist/ai/composer.js", {
        chunkNames: { ai: "vendor-chat" },
      }),
    ).toBe("vendor-chat");
    expect(classifyAwakenUiChunk("/app/node_modules/lucide/dist/esm/icons/x.js")).toBe("vendor-icons");
    expect(
      classifyAwakenUiChunk("/app/node_modules/.pnpm/acme-router@1.0.0/node_modules/acme-router/dist/index.mjs", {
        reactPackages: ["acme-router"],
      }),
    ).toBe("vendor-react");
    expect(classifyAwakenUiChunk("/app/src/App.tsx")).toBeUndefined();
  });

  it("detects circular chunk imports and fails the Rollup bundle plugin", () => {
    const cyclic = {
      "vendor-react.js": { type: "chunk", fileName: "vendor-react.js", imports: ["vendor-awaken-ui.js"] },
      "vendor-awaken-ui.js": { type: "chunk", fileName: "vendor-awaken-ui.js", imports: ["vendor-react.js"] },
    };
    expect(findCircularChunkCycles(cyclic)).toHaveLength(1);
    const plugin = assertNoCircularChunksPlugin();
    expect(() => plugin.generateBundle({}, cyclic)).toThrow(/Circular Rollup chunks detected/);

    const acyclic = {
      "index.js": { type: "chunk", fileName: "index.js", imports: ["vendor-awaken-ui.js", "vendor-react.js"] },
      "vendor-awaken-ui.js": { type: "chunk", fileName: "vendor-awaken-ui.js", imports: ["vendor-react.js"] },
      "vendor-react.js": { type: "chunk", fileName: "vendor-react.js", imports: [] },
    };
    expect(findCircularChunkCycles(acyclic)).toEqual([]);
    expect(() => plugin.generateBundle({}, acyclic)).not.toThrow();
  });

  it("produces Vite 8 Rolldown native codeSplitting groups matching classifyAwakenUiChunk", () => {
    const cs = createAwakenUiCodeSplitting({
      reactPackages: ["acme-router"],
      extraGroups: [{ name: "vendor-charts", priority: 50, test: (id) => id.includes("/acme-charts/") }],
    });
    expect(cs.groups.map((g) => g.name)).toEqual([
      "vendor-charts",
      "vendor-react",
      "vendor-awaken-ui-ai",
      "vendor-awaken-ui",
      "vendor-icons",
    ]);
    const aiGroup = cs.groups.find((g) => g.name === "vendor-awaken-ui-ai")!;
    expect(aiGroup.test("/app/node_modules/marked/lib/marked.esm.js")).toBe(true);
    expect(aiGroup.test("/app/node_modules/@awaken/ui/dist/core/index.js")).toBe(false);
  });
});
