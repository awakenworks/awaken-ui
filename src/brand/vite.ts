import { HEADLESS_CHUNK_PACKAGE_PREFIXES } from "../internal/headless/chunk-packages.js";
import { appearanceBootstrap, type AppearanceOptions } from "./appearance.js";
import { renderAdaptiveFaviconSvg } from "./marks.js";

/** Build/dev adapter with Vite's structural hook contract and no runtime dependency. */
export function brandFaviconPlugin(mark: string) {
  const href = `data:image/svg+xml,${encodeURIComponent(renderAdaptiveFaviconSvg(mark))}`;
  return {
    name: "awaken-brand-favicon",
    transformIndexHtml() {
      return [{
        tag: "link",
        attrs: { rel: "icon", type: "image/svg+xml", href },
        injectTo: "head" as const,
      }];
    },
  };
}

/** Install before paint; product identity is independent of light/dark preference. */
export function brandAppearancePlugin(brand: string, options: AppearanceOptions = {}) {
  return {
    name: "awaken-brand-appearance",
    transformIndexHtml: {
      order: "pre" as const,
      handler() {
        return [{
          tag: "script",
          children: `document.documentElement.dataset.brand=${JSON.stringify(brand).replaceAll("<", "\\u003c")};${appearanceBootstrap(options)}`,
          injectTo: "head-prepend" as const,
        }];
      },
    },
  };
}

/**
 * Deterministic Vite/Rollup `manualChunks` classifier for `@awaken/ui` consumers.
 * Keeps React runtime, `@awaken/ui` (plus its private headless runtime), and icon
 * sets in a strict DAG without `vendor-awaken-ui <-> vendor-react` circular cycles.
 */
export function classifyAwakenUiChunk(id: string): string | undefined {
  const normalized = id.replaceAll("\\", "/");
  if (!normalized.includes("/node_modules/")) return undefined;
  if (
    /\/node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?(?:react|react-dom|scheduler)(?:\/|$)/.test(
      normalized,
    )
  ) {
    return "vendor-react";
  }
  if (
    normalized.includes("/@awaken/ui/")
    || HEADLESS_CHUNK_PACKAGE_PREFIXES.some((prefix) => normalized.includes(`/${prefix}`))
  ) {
    return "vendor-awaken-ui";
  }
  if (/\/node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?lucide(?:-react)?(?:\/|$)/.test(normalized)) {
    return "vendor-icons";
  }
  return undefined;
}

export interface BundleChunkLike {
  readonly type: string;
  readonly fileName: string;
  readonly imports?: readonly string[];
}

/** Find directed chunk import cycles in a Rollup bundle map. */
export function findCircularChunkCycles(
  bundle: Readonly<Record<string, BundleChunkLike>>,
): readonly (readonly string[])[] {
  const graph = new Map<string, readonly string[]>();
  for (const item of Object.values(bundle)) {
    if (item.type === "chunk") {
      graph.set(item.fileName, item.imports ?? []);
    }
  }
  const visited = new Set<string>();
  const stack: string[] = [];
  const inStack = new Set<string>();
  const cycles: string[][] = [];

  const dfs = (node: string) => {
    visited.add(node);
    inStack.add(node);
    stack.push(node);
    for (const next of graph.get(node) ?? []) {
      if (!graph.has(next)) continue;
      if (!visited.has(next)) {
        dfs(next);
      } else if (inStack.has(next)) {
        const start = stack.indexOf(next);
        if (start >= 0) cycles.push([...stack.slice(start), next]);
      }
    }
    stack.pop();
    inStack.delete(node);
  };

  for (const node of graph.keys()) {
    if (!visited.has(node)) dfs(node);
  }
  return cycles;
}

/**
 * Rollup/Vite build plugin that fails production builds if any circular chunk
 * import cycle is introduced by `manualChunks`.
 */
export function assertNoCircularChunksPlugin() {
  return {
    name: "awaken-assert-no-circular-chunks",
    generateBundle(_options: unknown, bundle: Record<string, BundleChunkLike>) {
      const cycles = findCircularChunkCycles(bundle);
      if (cycles.length > 0) {
        const detail = cycles.map((c) => c.join(" -> ")).join("; ");
        throw new Error(`Circular Rollup chunks detected: ${detail}`);
      }
    },
  };
}
