import { HEADLESS_CHUNK_PACKAGE_PREFIXES } from "../internal/headless/chunk-packages.js";
import { appearanceBootstrap, type AppearanceOptions } from "./appearance.js";
import { renderAdaptiveFaviconSvg } from "./marks.js";
import { createBrandThemeCss, type BrandThemeBridgeOptions } from "./theme-bridge.js";

/**
 * Vite virtual-module plugin that compiles {@link createBrandThemeCss} once at
 * startup/build and serves the WCAG-checked layered CSS from `virtualId`
 * (defaults to `"virtual:awaken-brand-theme.css"`), eliminating manual CSS drift.
 */
export function brandThemeBridgePlugin(
  options: BrandThemeBridgeOptions,
  virtualId = "virtual:awaken-brand-theme.css",
) {
  const result = createBrandThemeCss(options);
  const resolvedId = `\0${virtualId}`;
  return {
    name: "awaken-brand-theme-bridge",
    resolveId(id: string) {
      return id === virtualId ? resolvedId : undefined;
    },
    load(id: string) {
      return id === resolvedId ? result.css : undefined;
    },
  };
}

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

export interface ClassifyAwakenUiChunkOptions {
  /** Additional packages to co-locate in the React chunk (e.g. a consumer router runtime). */
  readonly reactPackages?: readonly string[] | undefined;
  /** Additional packages to co-locate in the `@awaken/ui` chunk. */
  readonly uiPackages?: readonly string[] | undefined;
  /**
   * Split `@awaken/ui/ai` and its markdown/sanitizer runtime (`marked`, `dompurify`) into
   * a separate async-friendly vendor chunk (`vendor-awaken-ui-ai`) so non-AI routes stay lean.
   * Defaults to `true`.
   */
  readonly splitAiChunk?: boolean | undefined;
  /** Optional overrides for generated chunk names. */
  readonly chunkNames?: Readonly<{
    readonly react?: string | undefined;
    readonly ui?: string | undefined;
    readonly ai?: string | undefined;
    readonly icons?: string | undefined;
  }> | undefined;
}

const UI_RUNTIME_PACKAGES = ["marked", "dompurify"] as const;

function matchesNodePackage(normalizedId: string, packageName: string): boolean {
  const escaped = packageName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`/node_modules/(?:\\.pnpm/[^/]+/node_modules/)?${escaped}(?:/|$)`).test(
    normalizedId,
  );
}

/**
 * Deterministic Vite/Rollup `manualChunks` classifier for `@awaken/ui` consumers.
 * Keeps React runtime, `@awaken/ui` core (plus private headless runtime), `@awaken/ui/ai`
 * (plus markdown/sanitizer runtimes), and icon sets in a strict acyclic DAG without
 * `vendor-awaken-ui <-> vendor-react` cycles.
 */
export function classifyAwakenUiChunk(
  id: string,
  options?: ClassifyAwakenUiChunkOptions,
): string | undefined {
  const normalized = id.replaceAll("\\", "/");
  if (!normalized.includes("/node_modules/")) return undefined;

  const reactChunk = options?.chunkNames?.react ?? "vendor-react";
  const uiChunk = options?.chunkNames?.ui ?? "vendor-awaken-ui";
  const aiChunk = options?.chunkNames?.ai ?? "vendor-awaken-ui-ai";
  const iconsChunk = options?.chunkNames?.icons ?? "vendor-icons";
  const splitAi = options?.splitAiChunk ?? true;

  if (
    /\/node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?(?:react|react-dom|scheduler)(?:\/|$)/.test(
      normalized,
    )
    || options?.reactPackages?.some((pkg) => matchesNodePackage(normalized, pkg))
  ) {
    return reactChunk;
  }
  if (
    splitAi
    && (normalized.includes("/@awaken/ui/dist/ai/")
      || UI_RUNTIME_PACKAGES.some((pkg) => matchesNodePackage(normalized, pkg)))
  ) {
    return aiChunk;
  }
  if (
    normalized.includes("/@awaken/ui/")
    || HEADLESS_CHUNK_PACKAGE_PREFIXES.some((prefix) => normalized.includes(`/${prefix}`))
    || UI_RUNTIME_PACKAGES.some((pkg) => matchesNodePackage(normalized, pkg))
    || options?.uiPackages?.some((pkg) => matchesNodePackage(normalized, pkg))
  ) {
    return uiChunk;
  }
  if (/\/node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?lucide(?:-react)?(?:\/|$)/.test(normalized)) {
    return iconsChunk;
  }
  return undefined;
}

export interface RolldownCodeSplittingGroup {
  readonly name: string;
  readonly test: (id: string) => boolean;
  readonly priority?: number;
}

/**
 * Vite 8 / Rolldown native `rolldownOptions.output.codeSplitting` configuration
 * mirroring {@link classifyAwakenUiChunk}'s acyclic vendor DAG without deprecated
 * `manualChunks` warnings.
 */
export function createAwakenUiCodeSplitting(
  options?: ClassifyAwakenUiChunkOptions & {
    readonly extraGroups?: readonly RolldownCodeSplittingGroup[] | undefined;
  },
): { readonly groups: readonly RolldownCodeSplittingGroup[] } {
  const reactChunk = options?.chunkNames?.react ?? "vendor-react";
  const uiChunk = options?.chunkNames?.ui ?? "vendor-awaken-ui";
  const aiChunk = options?.chunkNames?.ai ?? "vendor-awaken-ui-ai";
  const iconsChunk = options?.chunkNames?.icons ?? "vendor-icons";
  const splitAi = options?.splitAiChunk ?? true;

  const groups: RolldownCodeSplittingGroup[] = [
    ...(options?.extraGroups ?? []),
    {
      name: reactChunk,
      priority: 40,
      test: (id) => classifyAwakenUiChunk(id, options) === reactChunk,
    },
    ...(splitAi
      ? [
          {
            name: aiChunk,
            priority: 30,
            test: (id: string) => classifyAwakenUiChunk(id, options) === aiChunk,
          },
        ]
      : []),
    {
      name: uiChunk,
      priority: 20,
      test: (id) => classifyAwakenUiChunk(id, options) === uiChunk,
    },
    {
      name: iconsChunk,
      priority: 10,
      test: (id) => classifyAwakenUiChunk(id, options) === iconsChunk,
    },
  ];
  return { groups };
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
