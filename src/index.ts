/**
 * Root entrypoint (`@awaken/ui`).
 *
 * Exports all L2 business-agnostic primitives from `@awaken/ui/core`, L1 headless
 * hooks/utilities from `@awaken/ui/headless`, and backward-compatible `@deprecated`
 * re-exports of L3/L4 composite layers (scheduled for removal in `1.0.0`).
 *
 * Prefer narrow subpath imports in new code:
 * - `@awaken/ui/pure`
 * - `@awaken/ui/headless`
 * - `@awaken/ui/core`
 * - `@awaken/ui/ai`
 * - `@awaken/ui/glassbox`
 * - `@awaken/ui/workbench`
 * - `@awaken/ui/suite`
 */
export * from "./core/index.js";
export * from "./headless/index.js";

/** @deprecated Import AI chat primitives from "@awaken/ui/ai" instead. Scheduled for removal in 1.0.0. */
export * from "./ai/index.js";

/** @deprecated Import glassbox patterns from "@awaken/ui/glassbox" instead. Scheduled for removal in 1.0.0. */
export * from "./glassbox/index.js";

/** @deprecated Import workbench patterns from "@awaken/ui/workbench" instead. Scheduled for removal in 1.0.0. */
export * from "./workbench/index.js";

/** @deprecated Import suite patterns from "@awaken/ui/suite" instead. Scheduled for removal in 1.0.0. */
export * from "./suite/index.js";
