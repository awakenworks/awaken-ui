/**
 * Package prefixes owned by the private headless layer so build tooling
 * (`@awaken/ui/brand/vite`) can co-locate headless chunks with `@awaken/ui`
 * without leaking vendor package names outside `src/internal/headless/`.
 */
export const HEADLESS_CHUNK_PACKAGE_PREFIXES = ["@base-ui/"] as const;
