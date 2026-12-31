/**
 * Package prefixes owned by the private headless layer (including transitive
 * positioning, focus-management, and external-store runtimes) so build tooling
 * (`@awaken/ui/brand/vite`) can co-locate headless chunks with `@awaken/ui`
 * without leaking vendor package names outside `src/internal/headless/` or
 * triggering circular Rollup chunks with consumer entry bundles.
 */
export const HEADLESS_CHUNK_PACKAGE_PREFIXES = [
  "@base-ui/",
  "@floating-ui/",
  "tabbable/",
  "use-sync-external-store/",
] as const;
