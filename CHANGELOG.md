# Changelog

## 0.43.0

- **`DataGrid` tbody/chips/sticky, `WizardStepper`, Copilot conversation store, `testIds` & `@awaken/ui/ai/markdown` (`@awaken/ui/core`, `@awaken/ui/glassbox`, `@awaken/ui/headless`, `@awaken/ui/workbench`, `@awaken/ui/ai`)** (`src/core/data/grid.tsx`, `src/workbench/wizard-stepper.tsx`, `src/headless/copilot-conversations.ts`, `src/ai/markdown.tsx`):
  - Add `WizardStepper`, `DataGrid` sticky headers/chips/tbody customizations, `SegmentedControl` & `CommandPalette` test hooks, `GlassBoxPipelineRail` / `GlassBoxProposalCard` enhancements, `createCopilotConversationStore`, and direct `@awaken/ui/ai/markdown` export.
- **Immutable Undo/Redo History Stack (`@awaken/ui/pure`, `@awaken/ui/headless`)** (`src/pure/history-stack.ts`, `src/headless/use-history-stack.ts`):
  - Export `createHistoryStack`, `pushHistory`, `replacePresentHistory` (live drag/scrub preview), `undoHistory`, `redoHistory`, `resetHistory`, `canUndoHistory`, and `canRedoHistory` with zero React/DOM dependencies.
  - Export `useHistoryStack` with bounded history depth, custom equality check, and opt-in `Mod+Z` / `Mod+Shift+Z` / `Ctrl+Y` keyboard shortcuts that automatically ignore editable inputs.
- **Visibility-Aware Overlap-Safe Polling (`@awaken/ui/headless`)** (`src/headless/use-visibility-interval.ts`):
  - Export `useVisibilityInterval` to suspend background-tab polling (`pauseWhenHidden`), prevent overlapping in-flight async ticks (`preventOverlap`), and support `runOnVisible`, `immediate`, and `onError`.
- **2D Canvas Handle Manipulation, Snapping & `CanvasViewport` Fixes (`@awaken/ui/pure`, `@awaken/ui/workbench`)** (`src/pure/canvas-viewport.ts`, `src/pure/canvas-handles.ts`, `src/workbench/canvas-viewport.tsx`, `src/workbench/canvas-selection-box.tsx`, `src/styles/components-canvas.css`):
  - Fix `CanvasViewport` toolbar Zoom In/Out buttons to anchor around viewport center instead of `(0, 0)` and forward caller pointer/wheel/keyboard handlers cleanly.
  - Export `CanvasPoint`, `screenToCanvasPoint`, `canvasToScreenPoint`, `getBoundsHandles`, `resizeBoundsFromHandle` (`Shift` aspect lock, `Alt` center resize, opposite-edge anchoring), `snapCanvasPoint` (target > guide > grid priority), `computePolygonMidpoints`, and `computePointsBounds`.
  - Export composable `CanvasSelectionBox` with 8 perimeter resize handles, zoom-scaled pointer dragging, `data-canvas-interactive="true"` pan isolation, arrow-key nudging, and `onCommit` history hook.
- **Transitive Headless Chunk Classification, Modularized Core Styles & Pattern Audit Gate (`@awaken/ui/brand/vite`, `@awaken/ui/testing`)** (`src/internal/headless/chunk-packages.ts`, `src/styles/components-forms.css`, `src/styles/components-data.css`, `src/testing/patterns.ts`, `src/testing/audit.ts`):
  - Include transitive headless runtime prefixes (`@floating-ui/`, `tabbable/`, `use-sync-external-store/`) inside `HEADLESS_CHUNK_PACKAGE_PREFIXES` so `classifyAwakenUiChunk` and `createAwakenUiCodeSplitting` eliminate Rollup circular-chunk workarounds in consumers.
  - Split the 500-line `components-forms-data.css` into `components-forms.css` and `components-data.css` with zero public CSS contract change.
  - Export `checkForbiddenPatterns`, `NO_RAW_SET_INTERVAL_RULE`, and `NO_RAW_FETCH_RULE`, integrated with `runDesignSystemAudit({ forbiddenPatterns })`.

## 0.42.0

- **`ErrorBoundary` panel variant & `formatError` hook (`@awaken/ui/core`)** (`src/core/feedback/error-boundary.tsx`, `src/styles/components-feedback-identity.css`, `src/core/index.ts`):
  - Add `variant?: "page" | "panel"` (`ErrorBoundaryVariant`) so embedded surface boundaries omit page-level horizontal centering/max-width constraints.
  - Add `formatError?: (error: Error) => string` so consumers can sanitize or redact error messages before presentation while keeping the core primitive product-neutral.
- **`useUiAppearance` brand scope & cross-tab sync (`@awaken/ui/core`)** (`src/core/overlays/appearance-menu.tsx`):
  - Add `brand?: string` to synchronize `document.documentElement.dataset.brand` for portaled overlays.
  - Add `syncCrossTab?: boolean` (default `true`) listening to `window` `"storage"` events to propagate theme and density changes across same-origin tabs with unmount cleanup.
- **`Tabs` visual variants (`@awaken/ui/core`)** (`src/core/navigation/tabs.tsx`, `src/styles/components-layout-navigation.css`, `src/core/index.ts`):
  - Add `variant?: "underline" | "segmented" | "pills"` (`TabsVariant`) with `--ui-*` token-only logical-property CSS recipes.
- **`ChatComposer` container tag, compact density, text send label & input styling (`@awaken/ui/ai`)** (`src/ai/composer.tsx`, `src/styles/components-chat.css`, `src/ai/index.ts`):
  - Add `as?: "form" | "div"` (`ChatComposerContainerTag`), `density?: "comfortable" | "compact"` (`ChatComposerDensity`), `sendContent?: ReactNode`, and `inputStyle?: CSSProperties`.
- **Vite brand bridge virtual plugin & testing parity/z-index gates (`@awaken/ui/brand/vite`, `@awaken/ui/testing`)** (`src/brand/vite.ts`, `src/testing/theme-bridge.ts`, `src/testing/boundaries.ts`, `src/testing/audit.ts`):
  - Export `brandThemeBridgePlugin(options, virtualId?)` to serve `createBrandThemeCss` output as a Vite virtual CSS module.
  - Export `checkBrandThemeBridgeParity(css, bridge, options?)` to verify light/dark contrast token parity (e.g. `--ui-color-on-accent`) between generated brand bridges and runtime stylesheets.
  - Add `disallowRawZIndexInExtensions?: readonly string[]` (`raw_z_index`) to `checkTokenUsage` and `runDesignSystemAudit` to block hardcoded inline `zIndex` literals (`|n| > 1`) in TS/TSX components.

## 0.41.0

- **Product-neutral `ErrorBoundary` primitive (`@awaken/ui/core`)** (`src/core/feedback/error-boundary.tsx`, `src/core/index.ts`, `src/styles/components-feedback-identity.css`):
  - Add reusable `ErrorBoundary` with declarative `title`, `retryLabel`, `secondaryAction`, custom `fallback`, `onError`/`onReset` hooks, and automatic `resetKeys` recovery on route/scope changes.
- **Vite 8 / Rolldown `createAwakenUiCodeSplitting` & AI vendor chunk split (`@awaken/ui/brand/vite`)** (`src/brand/vite.ts`):
  - Add `createAwakenUiCodeSplitting()` returning native `rolldownOptions.output.codeSplitting.groups` (with optional `extraGroups`) so Vite 8 consumers avoid deprecated `manualChunks` warnings.
  - Enable `splitAiChunk` (default `true`) in `classifyAwakenUiChunk` and `createAwakenUiCodeSplitting` to isolate `@awaken/ui/dist/ai/`, `marked`, and `dompurify` into `vendor-awaken-ui-ai`.
- **Redundant stylesheet detection (`--fix`) & `preset-console.css` budget** (`scripts/doctor.mjs`, `scripts/check-size-budget.mjs`):
  - Add `redundant-stylesheet` diagnostic and `--fix` auto-removal in `awaken-ui-doctor` for overlapping imports (`ai.css` + `chat.css`, `styles/family.css` + `brand/family.css`, and `preset-console.css` + its included layer sheets).
  - Add an explicit gzip size budget for `dist/styles/preset-console.css`.
- **Responsive `@container` queries on `FilterBar` & `BulkActionBar`** (`src/styles/components-forms-data.css`):
  - Add `container-type: inline-size` and `@container (max-width: 30rem)` wrapping rules so narrow drawer/split-pane toolbars adapt cleanly without viewport media queries.
- **Strict TS/TSX raw color-function enforcement (`@awaken/ui/testing`)** (`src/testing/boundaries.ts`):
  - Extend `disallowRawColorFunctions: true` to scan extensions configured in `disallowRawHexInExtensions` (e.g. `.ts`, `.tsx`) in addition to `.css`, closing dark-mode parity gaps from inline `rgb()`/`rgba()`/`hsl()` literals in React components.
- **React hook dependency hygiene** (`src/core/overlays/command-palette.tsx`, `src/i18n/react.tsx`):
  - Align `useEffect`/`useMemo` dependency arrays cleanly with Biome/ESLint exhaustive-deps rules.

## 0.40.0

- **Cross-file `color-scheme` aggregation in `awaken-ui-doctor`** (`scripts/doctor.mjs`):
  - Aggregate `[data-theme="<custom>"]` blocks across all scanned CSS files so component override blocks (e.g. `[data-theme="daylight"] .card { ... }`) no longer emit false-positive `custom-theme-missing-color-scheme` warnings once the root theme block declares `color-scheme: light` or `color-scheme: dark`.
- **Custom theme attribute mapping in `useUiAppearance`** (`src/core/overlays/appearance-menu.tsx`, `src/core/index.ts`):
  - Add optional `themeAttrMap?: { light?: string; dark?: string }` (`UiThemeAttrMap`) so products using domain theme names like `daylight` stay aligned with `createBrandThemeCss({ light: { themeAttr: "daylight" } })`.
- **`ChatComposer` `trailingActions` slot** (`src/ai/composer.tsx`):
  - Add optional `trailingActions?: ReactNode` rendered inside `.ui-chat-composer__actions` before the stop/send buttons for custom voice or quick-action controls.
- **Resolved contrast palettes from `createBrandThemeCss`** (`src/brand/theme-bridge.ts`, `src/brand/tokens.ts`):
  - Expose `resolvedPalettes` (`BrandResolvedPalette`) on `BrandThemeBridgeResult` so consumers can feed auto-computed `onAccent` palettes directly into `@awaken/ui/testing` `buildPaletteContrastPairs`.

## 0.39.0

- **Workbench state persistence (`storageKey`) & DataGrid sort affordance** (`src/internal/storage.ts`, `src/core/layout/resizable-split-pane.tsx`, `src/core/data/grid.tsx`, `src/styles/components-core.css`):
  - Add fail-safe `localStorage` persistence via `ResizableSplitPane.storageKey` and `DataGrid.columnVisibilityStorageKey`.
  - Add subtle idle sort affordance indicator (`⇅`) on sortable `DataGrid` columns so sortable headers are immediately discoverable.
- **Toast deduplication, cap & corner placement (`ToastProvider`)** (`src/core/feedback/toast.tsx`, `src/styles/components-feedback-identity.css`):
  - Add `dedupeKey` (in-place coalescing with `(×N)` repeat counter and timer reset) and `testId` on `ToastRequest`, plus `maxVisible` (default `5`) and `placement` (`"bottom-end" | "bottom-start" | "top-end" | "top-start"`) on `ToastProvider`.
- **`ChatComposer` test hook passthrough (`testIds`)** (`src/ai/composer.tsx`, `src/ai/index.ts`):
  - Add optional `testIds?: { input?, send?, stop? }` on `ChatComposer` so products can adopt the shared composer without breaking existing E2E selectors.
- **Built-in `AppearanceMenuGroup` & `useUiAppearance`** (`src/core/overlays/appearance-menu.tsx`, `src/core/primitives/ui-labels.tsx`, `src/i18n/zh-cn.ts`, `src/i18n/en-us.ts`):
  - Export drop-in Light/Dark/System theme and Comfortable/Compact density `DropdownMenu` radio controls plus `useUiAppearance` persistence hook, localized via `UiLabels.appearance` and both `zhCNUiLabels`/`enUSUiLabels` presets.

## 0.38.0

- **Neutral categorical visualization tokens (`--ui-viz-1..8`, `--ui-viz-*-soft`) & `useResolvedCssTokens`** (`tokens/contract.tokens.json`, `src/styles/contract.css`, `src/headless/use-resolved-css-tokens.ts`):
  - Add 8-step light/dark categorical visualization color tokens and soft fills to the DTCG contract so canvas/SVG/graph consumers share a unified neutral palette without hand-coding hex colors.
  - Export renderer-agnostic `readCssCustomProperties` and `useResolvedCssTokens` from `@awaken/ui/headless` with reactive `MutationObserver` updates on theme/brand changes.
- **Form & drawer ergonomics (`FormDrawer`, `Field`, `TextField`, `SelectField`)** (`src/core/overlays/form-drawer.tsx`, `src/core/forms/field.tsx`, `src/styles/components-forms-data.css`):
  - Add `submitButtonProps` and `cancelButtonProps` passthrough plus stable `data-slot="form-drawer-submit"` / `"form-drawer-cancel"` hooks to `FormDrawer`.
  - Add `controlSize?: "sm" | "md" | "lg"` and `inline?: boolean` (`.ui-field--inline`) to `Field`, `TextField`, `TextAreaField`, and `SelectField` for compact toolbar/topbar controls.
- **Expanded general-purpose icons in `@awaken/ui/icons`** (`src/icons/data.ts`, `src/icons/index.ts`):
  - Add 31 common neutral UI, chart, and interaction Lucide icons (`BarChart3`, `PieChart`, `TrendingUp`, `Plug`, `Move`, `Bookmark`, `Calculator`, `Tag`, `Terminal`, `ThumbsUp`, `ThumbsDown`, `ZoomIn`, `ZoomOut`, and more).
- **L4 pure layout `AppShell` primitive (`@awaken/ui/suite`)** (`src/suite/app-shell.tsx`, `src/styles/components-suite.css`):
  - Add responsive, route-free `AppShell` (`header`, collapsible `sidebar`, `main`, optional `aside`, `immersive`, `density`, and automatic mobile `Drawer` handoff).
- **Enhanced `@awaken/ui/testing` & `awaken-ui-doctor` guardrails** (`src/testing/contrast.ts`, `src/testing/audit.ts`, `scripts/doctor.mjs`):
  - Add `buildPaletteContrastPairs` and `tokenUsage.forbidNonEmptyRatchetBaseline` to lock zeroed-out repositories permanently at 0 raw-color violations.
  - Add `deprecated-core-symbol` and `hand-rolled-inline-confirm` advisory diagnostics to `awaken-ui-doctor`.

## 0.37.0

- **Unified CSS export mental model (`@awaken/ui/styles/family.css`, `@awaken/ui/styles/preset-console.css`)** (`package.json`, `src/styles/preset-console.css`):
  - Export `@awaken/ui/styles/family.css` alongside `@awaken/ui/brand/family.css` (100% backward compatible) so all stylesheets live consistently under `@awaken/ui/styles/*`.
  - Add `@awaken/ui/styles/preset-console.css` bundling `contract + core + glassbox + workbench + diff + suite` in canonical `@layer` order for 1-line console setup.
- **Built-in UI label presets (`@awaken/ui/i18n/zh-CN`, `@awaken/ui/i18n/en-US`)** (`src/i18n/zh-cn.ts`, `src/i18n/en-us.ts`):
  - Ship zero-React-runtime `zhCNUiLabels` and `enUSUiLabels` presets covering all L2 core and L3 AI/Glass-Box/Workbench label groups with 100% key parity so products wire `<AwakenUiProvider labels={zhCNUiLabels}>` in one line.
- **Progressive per-file token ratchet baseline in `@awaken/ui/testing`** (`src/testing/ratchet.ts`, `src/testing/audit.ts`, `src/testing/index.ts`):
  - Add `ratchetBaseline` (inline object or JSON file path) and `updateBaseline` to `runDesignSystemAudit({ tokenUsage })`, plus `applyTokenRatchetBaseline`, `buildTokenRatchetBaseline`, `loadTokenRatchetBaseline`, and `writeTokenRatchetBaseline`.
  - Guarantee 0 violations in new files, block regressions in grandfathered files, flag stale baselines when debt shrinks, and keep `undefined_token` strictly fail-closed.
- **`awaken-ui-doctor` `--fix`, `--strict`, `--json`, and theme/provider diagnostics** (`scripts/doctor.mjs`):
  - Add safe deterministic `--fix` (auto-runs `awaken-ui-codemod --write` and strips unused L3/L4 layer CSS imports).
  - Add advisory diagnostics for monolithic `components.css`/`styles.css` (with minimal layered replacement list), missing `AwakenUiProvider`/`UiLabelsProvider`, missing `data-brand` with `family.css`, custom `[data-theme="..."]` missing explicit `color-scheme` (for `light-dark()`), and incomplete `:root` `--ui-color-*` bridges.
- **Declarative brand theme bridge generator (`createBrandThemeCss`)** (`src/brand/theme-bridge.ts`, `src/brand/tokens.ts`, `src/internal/color-contrast.ts`):
  - Export `createBrandThemeCss` from `@awaken/ui/brand/tokens` to derive full layered `--ui-color-*` bridges from 4–5 seed colors via `oklab` `color-mix`, auto-select accessible `--ui-color-on-accent`, emit explicit `color-scheme` declarations (supporting custom `themeAttr` like `daylight`), and validate all concrete pairs against WCAG AA (`strict: true` throws on failure).

## 0.36.1

- **Fix `family.css` & `family.tokens.json` motion token serialization** (`scripts/build-tokens.mjs`, `src/styles/family.css`, `tests/testing-guardrails.test.ts`):
  - Read `MOTION_TOKENS.easeDetentPoints` and `durationMicro`/`durationPanel`/`durationReveal` (instead of string `easeDetent` and nonexistent `*Ms` fields) so `--aw-ease-detent` and `--aw-dur-*` emit valid CSS `cubic-bezier(0.22, 1, 0.36, 1)` and `160ms`/`240ms`/`500ms` values, guarded by a regression test.

## 0.36.0

- **Cross-suite spatial header & nested product domains (`@awaken/ui/suite`, `@awaken/ui/styles/suite.css`)** (`src/suite/suite-header-bar.tsx`, `src/suite/suite-switcher.tsx`, `src/styles/suite.css`, `src/styles/components-suite.css`):
  - Add L4 `SuiteHeaderBar` providing a unified 4-segment spatial coordinate header (`switcher`, `brand`, `context`, `actions`) with `--ui-z-header` sticky stacking and `surface` (`"hub" | "admin" | "ops" | "product"`) anchoring.
  - Extend `SuiteSwitcherProduct` with optional nested `subItems` so products like Workforce can present sub-domains (e.g. Business Data & Actions) directly under their owning product without masquerading as a separate product.
  - Export dedicated `@awaken/ui/styles/suite.css` layered stylesheet for narrow-CSS consumers.

## 0.35.1

- **`DataGrid` accessible table naming** (`src/core/data/grid.tsx`):
  - Forward `aria-label` and `aria-labelledby` onto the rendered native `<table>` element so screen readers and tests can address grids by accessible name.

## 0.35.0

- **Full `family.css` SSoT generation & 6-brand WCAG AA contrast gate** (`scripts/build-tokens.mjs`, `src/styles/family.css`, `tests/testing-guardrails.test.ts`):
  - Extend `pnpm tokens:generate` (`scripts/build-tokens.mjs --generate`) to generate both `src/styles/contract.css` (from `tokens/contract.tokens.json`) and `src/styles/family.css` (from `src/brand/tokens.ts`), enforcing 100% file parity on every build.
  - Lock all 132 brand × scheme × semantic color pairs across `works`, `agents`, `workforce`, `objects`, `data`, and `field` to WCAG AA (`>= 4.5:1`) in unit tests.
- **Real tree-shaken esbuild bundle budgets** (`scripts/check-size-budget.mjs`):
  - Add minified gzipped bundle budgets for tree-shaken `Button`-only (<= 2 KB), console CRUD subset (<= 68 KB), and full `@awaken/ui/core` (<= 135 KB) alongside CSS/pure entrypoint budgets.

## 0.34.0

- **Design Token Single Source of Truth (`tokens/contract.tokens.json` -> `src/styles/contract.css`)** (`scripts/build-tokens.mjs`, `tokens/contract.tokens.json`, `src/styles/contract.css`, `src/styles/family.css`):
  - Expand `tokens/contract.tokens.json` into the full W3C DTCG single source of truth covering colors, typography scale + font weights (`--ui-font-size-2xl/3xl`, `--ui-font-weight-regular/medium/semibold/bold`), large spacing (`--ui-space-8/10/12` in comfortable and compact densities), radii, control heights, overlay widths, shadows, opacity, motion, and z-index (`--ui-z-base`, `--ui-z-header`).
  - Add `pnpm tokens:generate` (`scripts/build-tokens.mjs --generate`) to generate `src/styles/contract.css` deterministically and enforce 100% CSS-to-DTCG and `family.css`-to-`FAMILY_PALETTES` parity on every build.
  - Map `--ui-color-danger-soft`, `--ui-color-success-soft`, and `--ui-color-warning-soft` in `src/styles/family.css` using perceptual `oklab` `color-mix`.
- **Strict Design Token Governance Rules in `@awaken/ui/testing`** (`src/testing/boundaries.ts`, `src/testing/audit.ts`):
  - Add `disallowRawColorFunctions`, `disallowRawZIndex`, and `disallowGlobalTokenMutation` options to `checkTokenUsage` and `runDesignSystemAudit`.

## 0.33.0

- **`DataGrid` explicit `sortable` support for server mode** (`src/core/data/grid.tsx`):
  - Add `sortable?: boolean` on `DataGridColumn<Row>` and resolve `isSortable = column.sortable ?? Boolean(column.sortValue)` so `mode="server"` columns render accessible `<button>` sort triggers without requiring dummy client `sortValue` functions, and non-sortable columns no longer emit misleading `aria-sort="none"`.
- **`runDesignSystemAudit` cross-file reduced-motion fix & unused style detection** (`src/testing/audit.ts`, `src/testing/index.ts`):
  - Pass all resolved CSS files as a single set into `checkReducedMotion` so a shared `@media (prefers-reduced-motion: reduce)` guard covers animations in sibling stylesheets.
  - Detect unused L3 layer stylesheets (`glassbox.css`, `ai.css`, `chat.css`, `workbench.css`) when `srcDir` is scanned and expose `unusedStyleImports` on `DesignSystemAuditReport`.
- **`AwakenUiProvider` composite root & `UiLabelsProvider` completion** (`src/core/primitives/awaken-ui-provider.tsx`, `src/core/primitives/ui-labels.tsx`, `src/core/overlays/command-palette.tsx`, `src/core/feedback/state.tsx`):
  - Export `AwakenUiProvider` from `@awaken/ui/core` composing `UiLabelsProvider`, `TooltipProvider`, `ToastProvider`, and `ConfirmProvider` in canonical order.
  - Stabilize `UiLabelsProvider` context reference across re-renders when inline `labels` literals are structurally unchanged.
  - Wire `CommandPalette` (optional `labels`, `UiLabelsProvider.commandPalette`) and `SurfaceGate` (optional `loading` and `error.retry`) to `UiLabelsProvider`.
- **`CardHeader` semantic heading & `DataTable` scroll region** (`src/core/surfaces/card.tsx`, `src/core/data/table.tsx`, `src/styles/components-forms-data.css`):
  - Add `headingAs?: "div" | "h2" | "h3" | "h4"` on `CardHeader` and normalize `.ui-card__title` heading margins.
  - Add optional `scrollLabel`, `scrollClassName`, and `compact` props to `DataTable` for built-in keyboard-scrollable dense tables.
- **Icon factory escape hatch & `awaken-ui-doctor` CLI** (`src/icons/index.ts`, `scripts/doctor.mjs`):
  - Export `createIcon` and `type IconData` from `@awaken/ui/icons` for safe consumer icon extensions.
  - Ship `awaken-ui-doctor` CLI for single-command root-import and unused-stylesheet diagnostics.

## 0.32.0

- **`FilterBar` a11y & slot hardening** (`src/core/data/filter-bar.tsx`, `src/styles/components-forms-data.css`):
  - Replace incomplete `role="tablist"`/`role="tab"` semantics with WAI-ARIA `role="group"` + `aria-pressed` toggle buttons, add `:focus-visible` and `forced-colors` rules, add inline `filters` slot, and inherit defaults from `UiLabelsProvider.filterBar`.
- **`BulkActionBar` DX completion** (`src/core/data/bulk-action-bar.tsx`):
  - Fix clear-button fallback order (`uiLabels.clear ?? uiLabels.reset ?? "Clear"`), add `sticky`, `totalCount`, and `onSelectAll` support, make `actions` optional, and inherit defaults from `UiLabelsProvider.bulkActionBar`.
- **Complete `UiLabelsProvider` coverage across L2 & L3** (`src/core/primitives/ui-labels.tsx`, `src/glassbox/ui-labels.ts`, `src/workbench/ui-labels.ts`, `src/ai/ui-labels.ts`):
  - Wire `ToastProvider` (with optional `dismissLabel`/`regionLabel`), `StreamConnectionPill`, `DeadlineMeter`, `ProblemNotice`, `FilterBar`, `BulkActionBar`, `ConfirmCard`, `GlassBoxPipelineRail`, `GlassBoxDependencyChain`, `GlassBoxProposalCard`, `StructuredDiff`, `EventReplayScrubber`, `ContextReturnBar`, `VerifiedCitationBar`, and `ChatDraftHandoffBanner` to `UiLabelsProvider`.
- **`CardHeader` leading `icon` & `eyebrow` slots** (`src/core/surfaces/card.tsx`):
  - Add `icon` and `eyebrow` structured slots alongside `title`, `subtitle`, and `actions`.
- **`DataGrid` server debounce** (`src/core/data/grid.tsx`):
  - Add `searchDebounceMs?: number` (defaults to `250` in `mode="server"` and `0` in `mode="client"`).
- **Vite chunk classifier & Design System Audit DX** (`src/brand/vite.ts`, `src/testing/index.ts`, `src/testing/audit.ts`):
  - Co-locate `marked` and `dompurify` in `vendor-awaken-ui` and add `ClassifyAwakenUiChunkOptions` (`reactPackages`, `uiPackages`, `chunkNames`) to `classifyAwakenUiChunk`.
  - Export `loadAllUiDistTokens` from `@awaken/ui/testing` and support automatic directory walking (`dirs`/`srcDir`) plus full dist token loading in `runDesignSystemAudit`.

## 0.31.0

- **`DataGrid` DX completion** (`src/core/data/grid.tsx`, `src/core/data/grid-mobile.tsx`):
  - Add `getRowProps?: (row, index) => DataGridRowProps` for native `<tr>` `data-testid`, `className`, `style`, and event merging, plus root `.ui-data-grid` `className` and `data-testid` passthrough.
  - Fix uncontrolled `setSort` to reset `page` back to `1` on sort changes.
  - Reuse IME-safe `SearchField` inside `DataGrid` toolbar with Escape-to-clear and inline clear button.
- **`awaken-ui-codemod` symlink & CI mode** (`scripts/codemod-subpaths.mjs`):
  - Resolve `pkgRoot` and CLI entrypoint via `realpathSync` so `pnpm exec awaken-ui-codemod` works reliably through `.bin` symlinks; fail fast if the symbol map is empty.
  - Add `--check` CI gate mode that exits non-zero when deprecated root `@awaken/ui` imports remain.
- **Node SSR overlay fallback** (`src/core/overlays/dialog.tsx`, `drawer.tsx`, `alert-dialog.tsx`):
  - Add `portal?: boolean` (default `typeof document !== "undefined"`) so `Dialog`, `Drawer`, and `AlertDialog` render semantic `role="dialog"` / `role="alertdialog"` markup in Node `renderToStaticMarkup` tests without consumer shims.
- **`UiLabelsProvider` completion & factory** (`src/core/feedback/state.tsx`, `src/core/primitives/ui-labels.tsx`):
  - Make `label` optional on `SkeletonList`, `LoadingState`, and `LoadingRow`, inheriting `useUiLabels().loading ?? "Loading..."`.
  - Export `createUiLabels` typed helper for consumer label dictionaries.
- **Vite circular-chunk guard & high-reuse B2B primitives**:
  - Export `classifyAwakenUiChunk`, `findCircularChunkCycles`, and `assertNoCircularChunksPlugin` from `@awaken/ui/brand/vite` (keeping headless vendor prefixes private under `src/internal/headless/chunk-packages.ts`).
  - Add L2 `FilterBar` and `BulkActionBar` to `@awaken/ui/core` using contract `--ui-*` tokens.
  - Add `runDesignSystemAudit` single-call composite gate to `@awaken/ui/testing`.

## 0.30.0

- Expand `UiLabelsProvider` with `dataGrid`, `formDrawer`, `taskTray`, and `canvasViewport` groups plus deep recursive merging; add uncontrolled `DataGrid` mode (`state`/`labels`/`renderLoading`/`renderEmpty` optional, `defaultSort`/`defaultDir`/`columnVisibility`); add `CardHeader` structured slots (`title`/`subtitle`/`actions`); add `Stack`/`Cluster` layout props and 21 enterprise icons.

## 0.29.0

- **L0–L4 physical directory alignment & DAG boundary enforcement**: Reorganize `src/` so physical directories map 1-to-1 with package subpaths (`src/pure`, `src/headless`, `src/core/*`, `src/ai` merging `src/chat`, `src/glassbox`, `src/workbench`, `src/suite`), replacing filename-regex exceptions in `scripts/check-boundaries.mjs` with strict directory-level DAG rules, compacting `src/index.ts` via layered re-exports (marking L3/L4 root re-exports for `1.0.0` removal), co-locating unit tests under `src/`, and migrating all remaining `forwardRef` components to React 19 native `ref` props.
- **L2/L3 `UiLabels` decoupling**: Remove L3 AI/Workbench label group fields from L2 `src/core/primitives/ui-labels.tsx` and introduce `UiLabelsExtension` augmented downward-only by `src/ai/ui-labels.ts` and `src/workbench/ui-labels.ts`.
- **Core primitive a11y/RTL fixes**:
  - `Tabs`: invert horizontal ArrowRight/ArrowLeft navigation in RTL, memoize `TabsContext` value, and scope `TabList` roving-tabindex effect dependencies.
  - `DataGrid`: render native `<button>` inside sortable `<th>` with `aria-sort` and `aria-hidden` sort indicators, replace physical `left`/`right` alignment with logical `start`/`end`, add explicit `locale` prop for deterministic sorting, and add keyboard `Enter`/`Space` row activation.
  - `Popover`: support all 12 standard placements (`top|bottom|left|right` with `start|center|end`), portal outside clipping ancestors by default (with optional `portalContainer`), and preserve `closeOnMouseLeave` across portaled trigger/popup boundaries.
- **Tooling, LightningCSS bundling, and CI hardening**:
  - Add Biome (`biome.json`, `pnpm lint`, including React hooks, a11y, and `noReactForwardRef`) and `publint --strict` + `@arethetypeswrong/cli` (`pnpm check:exports`).
  - Bundle and minify all published CSS entrypoints via LightningCSS (`scripts/build-styles.mjs`), add `@awaken/ui/styles/ai.css`, and guarantee canonical `@layer awaken.tokens,awaken.base,awaken.components;` preamble on every published stylesheet.
  - Split CI into parallel `check-js` (`pnpm check:js`) and `check-artifact` (`pnpm test:artifact`) jobs, and expand Playwright `browser-contracts` to run on both Chromium and WebKit.
- **Component boundary convergence & IDE TSDoc guidance**:
  - Mark legacy overlapping primitives/aliases `@deprecated` for `1.0.0` removal (`FieldShell`, `SelectFieldShell`, `DialogSurface`, `Toolbar*`, `Panel*`, `EditorForm`, and `LegacyUiTone` `"agent" | "status" | "priority"`).
  - Clarify `Badge` (compact counter) vs `StatusPill` (lifecycle status) vs `Chip` (icon/filter token with optional `onRemove` + `removeLabel`), and export `CoreUiTone`.
  - Upgrade `ArtifactCanvasDock` to reuse canonical `sanitizeCitationHref`, support SPA `renderLink`, and support optional dirty-close confirmation (`confirmDiscardOnClose` via `useDirtyOverlayGuard`).
  - Add "When to use / Instead use" TSDoc headers across overlapping overlays, data/diff views, feedback states, and confirmation/AI proposal components, and document unified extension contracts in `docs/component-matrix.md`.
- **Wave 1–3 (`0.x`) ecosystem readiness, new high-reuse L2/L3 primitives, DTCG tokens, Catalog & governance gates**:
  - **Wave 1 Codemod**: Ship zero-dependency `awaken-ui-codemod` (`scripts/codemod-subpaths.mjs`) to split root `@awaken/ui` imports into narrow L0–L4 subpaths and optionally migrate safe deprecated aliases/tones (`--fix-deprecated`).
  - **Wave 2 L2/L3 Primitives**:
    - `DropdownMenu` & `ContextMenu` (`src/core/overlays/menu.tsx`, backed by private Base UI `Menu` & `ContextMenu`) with checkbox/radio items, groups, shortcuts, separators, and submenus.
    - `MultiCombobox` (`src/core/forms/multi-combobox.tsx`, backed by Base UI `Combobox` `multiple`) with removable chips, `maxSelected`, Backspace removal, and CJK IME safety.
    - `TreeView` (`src/core/data/tree-view.tsx` + `src/pure/tree-view.ts`) with WAI-ARIA keyboard traversal, RTL arrow inversion, typeahead, single/multi selection, and ancestor-preserving search filtering.
    - `DatePicker` & `DateRangePicker` (`src/core/forms/date-picker.tsx` + `src/pure/calendar.ts`) with zero external date deps, explicit BCP 47 `Intl` formatting, min/max bounds, presets, and RTL keyboard grid navigation.
    - `Accordion` (`src/core/layout/accordion.tsx`, backed by Base UI `Accordion`) and interactive `ResizableSplitPane` (`src/core/layout/resizable-split-pane.tsx`).
    - Upgrade `DataGrid` (`src/core/data/grid.tsx` + `src/pure/data-grid.ts`) with `mode="server"`, multi-row selection (`selectedKeys` + indeterminate select-all), column visibility menu (`hiddenColumns`), and fixed-height windowed virtualization (`virtualize`).
    - L3 `CanvasViewport` (`src/workbench/canvas-viewport.tsx` + `src/headless/canvas-viewport.ts` + `src/pure/canvas-viewport.ts`) providing a product-neutral pan/zoom/grid canvas shell with floating toolbar and fit-to-bounds.
    - Split oversized CSS partials (`components-menu.css`, `components-pickers.css`, `components-canvas.css`, `components-suite.css`) so every stylesheet stays well below the 500-line limit.
  - **Wave 3 Tokens, Interactive Catalog & Governance Gates (staying on `0.x`)**:
    - Expand `styles/contract.css` with typography scale, elevation, opacity, semantic soft tints, and `[data-density="compact"]` console density mode; publish W3C DTCG JSON tokens (`@awaken/ui/tokens/contract.json`, `@awaken/ui/tokens/family.json`) via `scripts/build-tokens.mjs`.
    - Add interactive Design System Catalog at `/catalog` (`dev/catalog-gallery.tsx`) with live Brand × Theme × Direction × Density controls, search filter, and copyable subpath imports.
    - Add TypeScript AST API Surface snapshot gate (`pnpm check:api`, `api-surface.snapshot.json`) and gzipped bundle size budget gate (`pnpm check:size`) to `pnpm check:js`, plus `tests/visual/v029-contracts.spec.ts` in CI Chromium + WebKit matrix.

## 0.28.2

- Darken standalone `contract.css` `--ui-color-success` (`#1d753c`) and calibrate semantic badge/pill `oklab` tint strength (`9%`–`10%`) so `.ui-badge--success` maintains WCAG AA (>= 4.5:1) contrast under standalone contract tokens as well as family themes.

## 0.28.1

- Refine shared family surface polish and component clarity (`src/styles/family.css`, `src/brand/tokens.ts`, `src/styles/components-forms-data.css`, `src/styles/components-glassbox.css`, `src/styles/components-chat.css`):
  - Remove the redundant `0 0 0 1px` ring from `--aw-shadow-surface` and `--aw-shadow-overlay` so bordered cards and overlays render a crisp single edge without double-outline artifacts.
  - Separate `--ui-color-surface-raised` and `--ui-color-surface-hover` from `--ui-color-surface`/`--ui-color-surface-muted` in `family.css`, align default family radii (`6px` / `8px` / `10px`), and align `[data-brand="workforce"]` neutrals with the clean `works` base while updating its terracotta accent (`#b94218` / `#f07c4e`) in parity with `FAMILY_PALETTES.workforce`.
  - Upgrade `.ui-badge`, `.ui-status-pill`, and `.ui-chip` to quiet borderless surfaces with `oklab` soft semantic tints (`forced-colors` border preserved) and replace dashed internal dividers in Glass-Box and Chat citation bars with hairline solid rules.

## 0.28.0

- Add L2 searchable **`Combobox`** (`src/forms/combobox.tsx`, `defaultFilterComboboxOption`, backed by private `@base-ui/react/combobox` wrapper `src/internal/headless/combobox.ts` and dedicated layered stylesheet `src/styles/components-combobox.css` imported from both `styles/core.css` and `styles/components.css`):
  - Supports grouped and ungrouped options, multi-term case-insensitive filtering across `label`/`description`/`group`/`keywords`, controlled async search (`inputValue`/`onInputValueChange`/`loading`), custom `renderOption`, `clearable` reset, `Field` integration (`label`/`description`/`error`/`aria-invalid`), CJK IME composition safety (`isComposing` / `keyCode: 229` via `preventBaseUIHandler`), keyboard navigation skipping `disabled` options, `--ui-z-popover` stacking above open `Dialog`/`FormDrawer`, and `@media (prefers-reduced-motion: reduce)`, `@media (pointer: coarse)`, and `@media (forced-colors: active)` recipes with zero physical `left`/`right` CSS properties.
- Add optional **`<UiLabelsProvider>`** and **`useUiLabels()`** (`src/primitives/ui-labels.tsx`, exported from both `@awaken/ui/core` and `@awaken/ui`):
  - Provides composable nested default UI labels (`close`, `cancel`, `confirm`, `submit`, `search`, `clearSearch`, `clear`, `copy`, `copied`, `loading`, `empty`, `noMatches`, `details`, `collapse`, `expand`, `retry`, `previous`, `next`, `play`, `pause`, `reset`, `readOnly`, `selectPlaceholder`) with strict priority `explicit prop -> nearest UiLabelsProvider -> built-in English default` (100% backward compatible).
  - Wired into `Combobox`, `SearchField`, `CopyButton`, `JsonInspector`, `StructuredDiff`, `DiffView`, `EventReplayScrubber`, `ConfirmCard`, `GlassBoxPipelineRail`, `GlassBoxProposalCard`, `CommandPalette`, `Dialog`, `Drawer`, and `FormDrawer`.
- Add React 19 native **`ref` passthrough** on `Badge`, `StatusPill`, `Chip`, `Card`, `CardHeader`, `CardBody`, and `CardFooter` so `<Tooltip>` wraps them cleanly with zero React ref warnings and proper `aria-describedby` attachment.
- Add comprehensive unit tests (`tests/combobox.test.tsx`, `tests/ui-labels.test.tsx`, expanded `tests/tooltip.test.tsx` & `tests/layer-boundaries.test.ts`) and real-Chromium Playwright + `axe-core` contract suite (`dev/v028-gallery.tsx` at `/v028`, `tests/visual/v028-contracts.spec.ts` wired into `.github/workflows/ci.yml`'s `browser-contracts` job) covering Light, Dark, RTL, 390px mobile, `FormDrawer` + `Combobox` z-index & `elementFromPoint` hit-testing, and `Tooltip` ref passthrough.

## 0.27.1

- Add complete semantic z-index ladder to `styles/contract.css` (`--ui-z-sticky: 900`, `--ui-z-overlay: 1000` kept for backward compatibility, `--ui-z-modal: 1050`, `--ui-z-popover: 1060`, `--ui-z-tooltip: 1080`, `--ui-z-toast: 1100`) and migrate overlays, popovers, tooltips, sticky bars, and suspended drawers/toasts so popovers and tooltips always stack cleanly above open modals while active modals retain presentation authority over background toasts.
- Enforce strict browser vs Node TypeScript isolation: `tsconfig.build.json` sets `"types": []` and excludes `src/testing/**`, while `tsconfig.testing.json` compiles `src/testing` with `"types": ["node"]`; `scripts/check-boundaries.mjs` and `tests/package-exports.test.ts` forbid `node:*` imports in browser source and verify every declared `package.json` `exports` target exists on disk after build.
- Replace the remaining 3 physical `left`/`right` CSS properties (`components-diff.css`, `components-core.css`) with logical properties (`text-align: end`, `border-inline-end`, `border-inline-end-color`), complete `styles/themes/oversight.css` with `--ui-color-decision` and motion tokens (`--ui-ease-detent`, `--ui-duration-micro`, `--ui-duration-panel`, `--ui-duration-reveal`), add a WCAG 2.2 AA standalone `[data-theme="dark"]` fallback palette in `styles/contract.css`, and add `@media (forced-colors: active)` support to `components-overlays.css` and `components-forms-data.css`.
- Add a dedicated `browser-contracts` GitHub Actions CI job (`.github/workflows/ci.yml`) running deterministic Chromium behavior, geometry, and Axe contract suites on every push and pull request.
- Extend `tests/styles-contract.test.ts`, `tests/package-exports.test.ts`, and `tests/visual/v027-contracts.spec.ts` (including real-Chromium proof that a `Tooltip` inside an open `FormDrawer` stacks strictly above the drawer viewport and renders unobscured).

## 0.27.0

- Wrap all published CSS entrypoints and partials in native CSS Cascade Layers with canonical order `@layer awaken.tokens, awaken.base, awaken.components;` (100% backward compatible):
  - `@layer awaken.tokens`: `styles/contract.css`, `styles/family.css` (token definitions), `styles/themes/awaken.css`, `styles/themes/oversight.css`.
  - `@layer awaken.base`: `styles/icons.css`.
  - `@layer awaken.components`: all component stylesheets, `styles/brand.css`, `styles/motion.css`, `styles/motion-schematics.css`, and `.aw-appearance-select` in `styles/family.css` (preserving `.aw-appearance-select` precedence over `.ui-input`).
  - Consumers can now override any `@awaken/ui` token or component rule with a single unlayered class selector and zero `!important`, while `.ui-command-palette__input:focus-visible { outline: none !important; }` prevents double focus rings under unlayered global `:focus-visible` rules.
- Add explicit business-agnostic React L2 entrypoint `@awaken/ui/core` (`src/core/index.ts`), exporting strictly neutral primitives, forms, overlays, data, feedback, layout, surfaces, navigation, and identity components with zero L3 (`ai`, `glassbox`, `workbench`), L4 (`suite`), `brand`, or `testing` imports.
- Add explicit framework-agnostic pure TypeScript entrypoint `@awaken/ui/pure` (`src/pure/index.ts`) with guaranteed zero `react`, `react-dom`, or visual UI runtime imports (`saveSessionDraft`, `peekSessionDraft`, `takeSessionDraft`, `clearSessionDraft`, `isSensitiveKey`, `redactSensitive`, `diffStructuredObjects`, `computeDeadlineStatus`, `formatDeadlineDuration`, `orderContextRows`, `summarizeContextPanel`, `collectCitationTokens`, `sanitizeCitationHref`, `verifyCitationsInText`, `canOverwriteField`, `filterProtectedAiPatch`, `deriveConfirmCardState`, `filterEffectiveDiffRows`, `toneForConfirmState`, `selectVisibleTasks`, `DEFAULT_TASK_TRAY_TIMINGS`).
- Mark `react` and `react-dom` as optional in `peerDependenciesMeta` so non-React consumers (Astro, Vue, Node scripts) can install `@awaken/ui` for `./pure`, `./i18n`, `./motion`, `./testing`, and `./styles/*` without peer-dependency warnings.
- Enforce `@awaken/ui/core` neutrality and `@awaken/ui/pure` transitive zero-React runtime graph in `scripts/check-boundaries.mjs`, `tests/layer-boundaries.test.ts`, and `tests/pure-runtime.test.ts`.
- Add real-Chromium Playwright + `axe-core` contract suite (`tests/visual/v027-contracts.spec.ts`) covering CSS `@layer` overrides, `CommandPalette` focus/IME/keyboard/RTL/mobile, `Tooltip` ARIA preservation, and `FormDrawer` footer geometry & dirty-close guard across Light & Dark themes.

## 0.26.0

- Add `@awaken/ui/testing` Node/Vitest quality & governance guardrails subpath:
  - WCAG 2.2 contrast checker (`parseColor`, `relativeLuminance`, `contrastRatio`, `checkContrastPairs`) supporting `#rgb`, `#rrggbb`, `rgb(...)`, and CSS Color 4 `oklch(...)` with gamut clamping.
  - Boundary & ratchet helpers (`extractCssCustomProperties`, `extractVarReferences`, `loadContractTokens`, `checkTokenUsage`, `checkReducedMotion`, `checkFileLineLimits` with stale-exemption detection).
  - Enforced boundary separation in `scripts/check-boundaries.mjs` so browser layers never import `@awaken/ui/testing`.
- Export layered CSS entrypoints (`@awaken/ui/styles/core.css`, `chat.css`, `glassbox.css`, `workbench.css`, `diff.css`) while keeping `styles/components.css` and `styles.css` 100% backward compatible.
- Complete `styles/themes/awaken.css` to map all newer `contract.css` color and motion tokens (`--ui-color-surface-muted`, `--ui-color-surface-raised`, `--ui-color-border-strong`, `--ui-color-accent-soft`, `--ui-color-warning-text`, `--ui-color-decision`, `--ui-ease-detent`, `--ui-duration-micro`, `--ui-duration-panel`, `--ui-duration-reveal`) with safe fallback expressions.
- Add `@deprecated` JSDoc migration notices on L3/L4 root re-exports in `src/index.ts` pointing consumers to `@awaken/ui/ai`, `@awaken/ui/glassbox`, `@awaken/ui/workbench`, and `@awaken/ui/suite` without breaking existing imports.
- Add L2 visual `CommandPalette` (`defaultFilterCommandPaletteItems`) built on shared `Dialog` with ARIA combobox/listbox semantics, grouping, wrap-around keyboard navigation skipping disabled items, CJK IME composition safety, controlled/async query support, and `.ui-kbd` shortcut badges.
- Add L2 `Tooltip` and `TooltipProvider` primitives backed by private `@base-ui/react/tooltip` wrapper (`src/internal/headless/tooltip.ts`).
- Enhance `inspectTranslationCatalog` (`src/i18n/catalog-structure.ts`) to catch locale-name leakage tags, corrupted MT unit artifacts (`毫秒(千米)`), and 3x consecutive multi-character word stuttering when absent from source.

## 0.21.0

- Add shared semantic motion tokens (`--ui-ease-detent`, `--ui-duration-micro`,
  `--ui-duration-panel`, `--ui-duration-reveal`) and decision accent
  (`--ui-color-decision` / `--aw-decision`) to `styles/contract.css` and
  `brand/family.css`, plus pure JS/TS structured exports in
  `@awaken/ui/brand/tokens` (`FAMILY_PALETTES`, `resolveFamilyPalette`,
  `MOTION_TOKENS`, `FONT_STACKS`) for Remotion, SVG, and video renderers.
- Export optional product-neutral architectural craft CSS primitives
  (`@awaken/ui/styles/motion.css`: rim/surface spotlight, specular sweep,
  focal-plane dimming, blueprint grid, corner crosshairs, live SVG schematic
  nodes/flow wires, roll/underline links, disclosure rotation, `.ui-kbd`
  keycaps, progressive staggered reveal, status pulse, and sliding pill rail)
  and framework-independent DOM helpers (`@awaken/ui/motion`: `MOTION_TOKENS`,
  `formatShortcutKeys`, `prefersReducedMotion`, `bindPointerSpotlight`,
  `positionSlidingPill`, `triggerSpecularSweep`, `observeReveal`,
  `bindScrollChapters`) with native `prefers-reduced-motion` and
  `forced-colors` guards.
- Add `DiffView` data primitive, `DelegationStamp` / `PersonalRuleCard` glassbox
  primitives, and additional `AlertDialog` / `SectionHeader` / `SecretField`
  composition slots.

## 0.20.0

- Add optional `ChatApproval.approveDisabled` to withhold approval without
  disabling rejection or the decision note. Pending still blocks every action;
  products retain request, review, permission and effect ownership.

## 0.19.2

- Keep a yielded responsive popup below the existing overlay layer and disable
  its pointer hit area, so it cannot cover or intercept a higher confirmation
  after its retained host moves to the document overlay destination.

## 0.19.1

- Keep a higher modal confirmation authoritative when an open dock changes to
  an overlay. The existing headless owner yields lower modality until focus
  returns, preserving the original opener and mounted child state. Modal Dialog
  and AlertDialog now expose their actual `aria-modal` semantics explicitly.

## 0.19.0

- Let a retained Drawer opt into dismissible inline details. The same popup
  owns focus entry, scoped Escape and explicit return focus across responsive
  inline/overlay changes, preserving drafts and child controllers. Persistent
  editor rails retain their existing default behavior.
- Keep a closed retained inline popup hidden even when its viewport uses the
  inline layout recipe; presentation changes never reveal closed content.

## 0.18.2

- Render generated Markdown tasks as disabled native checkbox states named from
  their own sanitized item text. Nested task names remain independent; blank
  markers expose no unnamed control. Model output cannot imply a task mutation.

## 0.18.1

- Keep qualified secret-value names masked while preserving opaque references
  and count metadata. Publish a fresh archive identity for immutable consumers.

## 0.18.0

- Add pure `redactSensitive` and `isSensitiveKey` presentation helpers for nested
  JSON, header/camelCase keys, URL credentials and explicit sensitive paths.
  Callers own translated replacement text; original invocation data is preserved.

- Use the stronger existing accent ink for compact Agent badges, chips and
  status pills so small text remains readable on canvas and muted surfaces.

## 0.16.0

- Add optional `SchemaForm.onValidityChange` and form/source presentation for
  one shared JSON editor. Basic root types reuse the caller Schema. Retain invalid text, refresh valid source after caller
  edits, and keep remaining row buffers aligned after array removal. Domain
  validation and caller values remain with the consuming application.

## 0.15.4

- Keep queued notifications beneath active modals so they cannot intercept a
  dialog action or dismiss it as an outside click. Notification controls return
  after the modal closes.

## 0.15.3

- Keep mounted chat inputs usable after a collapsed pane is revealed. The
  existing composer measurement also follows width changes without changing
  the draft, focus, send behavior, or public props.

## 0.15.2

- Restrict read-only field backgrounds to native inputs and textareas.
  Interactive selects retain their surface color, including controls in an
  isolated dark presentation context. Disabled controls keep their recipe.

## 0.15.1

- Keep JSON copy controls icon-only, with translated accessible names and
  tooltips. Long labels no longer wrap inside a square icon button. Disclosure,
  source content, clipboard feedback and public props remain unchanged.

## 0.15.0

- Add optional `Dialog.restoreFocusTo` for native-autofocused forms and immediate
  successful unmounts. Products provide the opener; the existing headless modal
  remains the sole focus-restoration owner.
- Modal `onOpenChange` callbacks may return `false` to decline dismissal. One
  private adapter cancels the engine transition, retaining modal focus until an
  actual accepted close rather than leaving stale outside-dismissal state.
- Remove the redundant document Tab trap and forced close focus from
  `DialogSurface`; keyboard containment and restoration use the same modal
  engine as other shared overlays.

## 0.14.0

- Add optional `DesignWorkbench.defaultRailCollapsed` so products can start
  manual design with the main editor at full width. Omission preserves the
  existing expanded default; later default changes do not reset user choices.
- Collapse uses native hidden semantics while retaining the same mounted rail.
  Describe and explicit expansion preserve unsent inputs and test content.
  Products retain mode, availability, conversation and command ownership.

## 0.13.2

- Keep neutral empty-state titles, explanations and actions stacked instead of
  squeezing them into the loading-row recipe. Existing status loading rows
  remain compact; long translated and unbroken text wraps inside either layout.
- No component prop, DOM, token, callback, artifact or product-state change.

## 0.13.1

- Reveal the mounted assistant when a product opens Describe after a test or
  repair request, even if the rail was collapsed. Hiding it from Describe
  returns to Design rather than leaving an empty mobile view. Unsent inputs
  and the prior rail preference remain intact; no new product state or API.

## 0.13.0

- Consolidate static translation-catalog checks under the optional i18n export:
  fragment ownership, key coverage, parameters, exact code literals and
  unexplained generator remnants. Products retain copy and semantic review.
- No change to locale resolution, runtime fallback, preferences or draft state.

## 0.12.1

- Keep workbench mode controls and the assistant rail reachable while editing
  long desktop forms. The rail uses its own bounded scroll region; mobile
  retains one ordinary page scroll and the same mounted content.
- Split workbench styling by responsibility without changing public imports.

## 0.12.0

- Extend DesignWorkbench with optional product-owned Test content and a
  collapsible assistant rail. Design, Test and Review share the main workspace;
  content stays mounted so drafts, conversations and test tasks survive switches.
- Show the mode controls on desktop as well as mobile. Consumers must open
  Review explicitly; it no longer competes with the editor below the fold.
- Correct the component inventory to the frontend-owned Console artifact format.

## 0.11.1

- Preserve rich placeholder node identity by name and occurrence when a
  translation reorders the sentence. Locale changes no longer swap uncontrolled
  input drafts between fields. Unknown placeholders remain literal text.

## 0.11.0

- Make invalid/missing date data render safely through one shared formatter.
- Share one locale store between React views and imperative product messages;
  add safe rich placeholders that preserve user content and React interaction.
- Load product-owned language chunks before switching, fence stale requests and
  retain drafts on failures. Share the accessible language selection control.
- Prepare the built package when installing a pinned GitHub revision; Rust
  interoperability tests remain in repository CI rather than consumer install.

## 0.10.0

- Own Console artifact emission through the optional Node build export and
  the `awaken-ui-artifact` Rust host reader. Products retain API/profile policy;
  Foundation no longer defines Console delivery.
- Use one version 2 format without unverified source/dependency provenance or
  unused browser comparison logic. UTF-8 byte ordering and actual Node-to-Rust
  tests prevent locale-dependent build/host digest disagreement.

## 0.9.0

- Add the product-neutral i18n engine for BCP 47 locale resolution, explicit
  fallback chains, interpolation, plural categories and locale-bound `Intl`
  formatting.
- Add the React provider contract for product-owned catalogs, preference
  persistence, browser-language initialization, cross-tab updates and document
  `lang`/`dir`, including RTL locales. No product copy moved into the package.

## 0.8.2

- Align supplied event markers with the title instead of stretching their slot
  through the event body and metadata.

## 0.8.1

- Render a supplied EventItem marker without a second default dot, including
  forced colors. Empty markers retain the existing timeline dot and rail.

## 0.8.0

- Keep optional-icon notice actions inside narrow layouts.
- Fix multi-column DescriptionList collapsing at the 40rem breakpoint.
- Keep long tab labels inside a horizontally scrollable strip with visible
  keyboard focus, preserving product-owned selection and panel state.

## 0.7.0

- Add shared Lucide functional icon nodes and thin React renderers for React and
  Astro consumers, preserving Workforce geometry while standardizing size, stroke
  and accessibility defaults.
- Replace character-based default icons in shared chat, feedback, navigation,
  overlays and forms; controls retain caller-owned names and actions.
- Loading icons honor reduced motion.

## 0.6.0

- Add optional family palettes and shared system/light/dark appearance control,
  consolidating website and Agents persistence with one prepaint implementation.
- Family consumers reuse local font stacks, status colors, 4px radii and compact
  desktop / comfortable touch metrics while retaining route and domain ownership.
- Existing origin-local theme preferences migrate once; blocked storage preserves
  usable live selection, and React and native Astro controls share one controller.

## 0.5.0

- Move the existing Awaken brand geometry and palettes from the website into
  optional framework-independent brand exports, with React and Vite adapters.
- All product marks, suite entries, downloads and favicons consume one source.
  Cloud uses the company master mark with its product name.
- Brand renderers support explicit/automatic surfaces, decorative/named images,
  system color schemes and forced colors without importing product state.

## 0.4.0

- Consolidate SuiteSwitcher and link dismissal from existing consumer distributions.
- Shared DataGrid, SchemaForm, SecretField and JsonInspector now apply their own
  input/button recipes. SecretField associates unique labels with password inputs.
- Add opt-in intrinsic column layout (`DataTable layout="auto"`), consolidating
  Cloud's table recipe while preserving the default grid-column contract.
- Consolidate native grid tables, bare cards, responsive toolbar layout and field
  typography. Optional tokens add xs/control font sizes, raised/muted surfaces,
  strong borders, soft accent backgrounds and warning text with neutral fallbacks.
- Consumers remove local generic recipes and no-op wrappers; keep product copy,
  state, routes and token values in the product.


- Keep fenced-code copy controls working after parent rerenders, label changes
  and React Strict Mode effect replay; dispose pending clipboard feedback when
  the Markdown view is replaced or unmounted.

## 0.3.0

- Add an opt-in semantic mobile card presentation to `DataGrid`, including a
  caller-owned accessible row action and mobile loading slot.
- Make the package boundary check resolve file URLs correctly on Windows.
