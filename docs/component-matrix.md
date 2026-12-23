# Component authority and migration matrix

This document is the inventory and migration source of truth for
`awaken-1.0.0-dev`, `awaken-flow` (Workforce), `oversight-next`, `awaken-cloud`, `awakenworks.com`, and `@awaken/ui`. It records ownership;
the normative boundary rules remain in [architecture.md](architecture.md) and
[development-standards.md](development-standards.md).

## End-to-end target

```text
feature/domain state
        |
product adapter (copy, icons, routes, DTO mapping)
        |
@awaken/ui (DOM, interaction, presentation state)
        |
Base UI (private headless behavior)
        |
product token map -> --ui-* contract -> shared structural CSS

product locale registry + one catalog -> @awaken/ui/i18n -> lang/dir + Intl
```

There is one behavioral owner per responsibility. A product-local file is
allowed only when it is a thin adapter or owns product/domain behavior. A
parallel generic implementation is not an accepted migration state.

## Static ownership

| Bounded context | Shared authority | Awaken | Oversight | Status / required decision |
| --- | --- | --- | --- | --- |
| Buttons and clipboard | `Button`, `CopyButton` | variant adapter | variant/icon adapter | complete |
| Identity | `Avatar`, `Identity`, `IdentityCard` | transcript actor mapping | `EntityIdentity` icon adapter | shared identity; generated `EntityIcon` remains product-owned |
| Agent conversation | composer, message/list, markdown, thinking, reasoning, tool call, approval, draft/scroll hooks | wire-event/session-log adapter | DTO/i18n/icon adapter | shared |
| Fields and selection | Field, text/area/select, checkbox, native switch, segmented control, CheckPicker, `Combobox` | class/copy adapters | direct/thin exports | complete; native input is the switch event authority; `Combobox` owns searchable single selection via private Base UI wrapper |
| Schema/configuration | `SchemaForm`, `SecretField` | schema/copy/class adapters | product forms map DTOs into shared fields | shared renderer and secret-state machine complete |
| Data display | Card, badges/chips/status, table atoms, DataGrid, StatCard/StatGrid, panel, states | class and query-state adapters | direct/thin exports | complete for product-neutral display behavior |
| Layout | Stack, Cluster, SplitPane, ToolbarRow, Panel, SectionHeader, Toolbar | adoption pending by page | direct exports | shared authority exists |
| Transient feedback | Toast queue/provider | tone/API adapter | i18n/icon/API adapter | shared |
| Contextual notices | `InlineNotice` structure, tone, actions and caller-selected live-region semantics | all former `.banner` variants use `InlineNotice`; product supplies copy, icons, actions and urgency | migrate reason-code and setup-handoff presentation through domain adapters | shared authority; announcement delivery and dismissal persistence remain product-owned |
| Description metadata | native `DescriptionList` composition | adopt for neutral metadata where present | migrate repeated `dl` and key/value recipes | shared authority; Cloud billing/subscription metadata is also a consumer |
| In-page tabs | `Tabs`, `TabList`, `Tab`, `TabPanel` | agent-editor stages and nested panels use shared Tabs; draft state stays in the product | migrate controlled panel tabs | shared authority; `SegmentedControl` is value selection only |
| Addressable tab navigation | `TabNav`, `TabNavItem` | Session views use Router-backed `TabNavItem`; URL owns selection and history | migrate `SurfaceTabs` presentation; retain route matching | shared presentation; product owns URL state and Router links |
| Hierarchy navigation | `Breadcrumbs`, `BreadcrumbItem` | workspace hierarchy adapter | org/workspace/project adapter | shared presentation; Cloud has no current breadcrumb requirement |
| Event sequences | `EventList`, `EventItem`, `EventTime` | trace-span adapter | run/issue/activity adapters | shared leaf structure only; sorting, folding, streaming and domain event models stay local |
| Modal overlays | Dialog, Drawer, AlertDialog, ConfirmProvider, DialogSurface, Popover, CommandPalette, Tooltip | thin adapters | thin visual adapters | shared behavior |
| Glass-Box primitives | `GlassBoxPipelineRail`, `GlassBoxProposalCard`, `GlassBoxDependencyChain`, `TermHelp`, `InlineConfirmButton` | adoption pending by surface | adoption pending by surface | shared presentation & headless popover/confirmation behavior; products supply localized labels, domain stages/dependencies, and mutations |
| Suite navigation | `SuiteSwitcher` product/destination menu semantics and layout | labels/icons/Cloud URLs adapter | labels/icons/Cloud URLs adapter | shared; Cloud remains the only route and authorization authority |
| Authoring/editor chrome | `EditorForm`, `AuthoringHeader`, `AuthoringGuide`, `DesignWorkbench`, controlled tab state | product editor composition and candidate/draft authority | thin modal/editor adapters | shared Describe/Design/Test/Review with mounted content and collapsible rail; execution and publication remain product-owned |
| Inspectors | `JsonInspector` | i18n/class adapter | shared inspector available where raw JSON is appropriate | disclosure, serialization and clipboard state shared |
| Trace views | shared chat/tool/approval/JSON primitives | `session-log` → span projection | run-event → tool/approval/output projection | intentionally separate domain projections; no common DTO |
| Usage and analytics | display primitives only | Awaken token/cache billing projection | Oversight run/domain analytics | intentionally product-owned calculations |
| Product identity generation | none | product-owned | `EntityIcon` prompt/hash/rendering | intentionally product-owned |
| Routing/API/query state | none | product-owned | product-owned | never shared |
| Internationalization | locale resolution, fallback, interpolation, plural rules, explicit `Intl`, React preference/document projection, `UiLabelsProvider` / `useUiLabels` | one product locale registry and catalog | one product locale registry and catalog | shared engine supports arbitrary admitted BCP 47 locales; optional `UiLabelsProvider` supplies default UI copy across primitives while explicit props always win |
| Console artifact compatibility | UI build writer and `awaken-ui-artifact` reader | product build/runtime and API/profile policy | product build/runtime and API/profile policy | UI repository owns byte format; Foundation has no Console responsibility |

`awaken-cloud` is the third consumer. Its console keeps OAuth/session state,
operator and tenant authorization, Billing/Organization/Operations DTOs and API
calls, navigation, copy, and Cloud token mapping. Shared Button, Card, Badge,
Table, loading/error state, and neutral layout primitives are authoritative;
the former inline-style implementations were removed during adoption.

Each product builds and serves one Console artifact using the frontend-owned
build writer and paired Rust reader described in [architecture.md](architecture.md#optional-frontend-artifact-build-tool).
Products own API/profile admission and immutable release publication. React
components infer no deployment posture, artifact admission or product authority.

## Current audit evidence

The 2026-07-24 completion audit re-read every production file under both
consumer `web/src` trees and every public shared export. It also searched the
consumer trees for direct clipboard access, headless-library imports, portals,
native confirmation APIs, and raw dialog implementations.

The remaining same-name cross-product components are deliberately split as
follows:

| Same-name surface | Decision |
| --- | --- |
| `Button`, `Card`, `Badge`, `CopyButton`, `StatusPill` | Shared authority with product class/icon/copy adapters only. |
| `TopChrome`, `AppShell` | Product-owned information architecture, routes, session/scope state, and responsive shell composition; the duplicated suite menu is replaced by shared `SuiteSwitcher`, while each shell supplies its labels, icons and Cloud-projected URLs. |
| `HomeSurface`, `EnvironmentsSurface` | Same generic page names but different product DTOs, operations, permissions, and terminal states; only their neutral fields, cards, states, tables, overlays, and drawers are shared. |

No consumer production source imports Base UI, Radix, Headless UI, or another
headless implementation. No consumer production source writes to the
clipboard directly. The one remaining textual `role="dialog"` occurrence is an
explicit role passed to shared `AlertDialog` by Oversight's consequence-preview
adapter; it is not a product-owned dialog implementation.

Notable consolidations discovered during the audit:

- Oversight Markdown now delegates detection, code-block wrapping, clipboard
  status, failure handling, timer cleanup, and narrow GFM table layout to shared `ChatMarkdown`; it keeps
  only its sanitized link renderer and Mermaid enhancement.
- Shared `ToolCallCard` keeps action/status and arbitrarily long caller badges
  inside its own card at narrow widths; products still own badge meaning and copy.
- Oversight Modal and Drawer now delegate semantic DOM, focus, dismissal,
  portal, title, close control, body, and footer structure to the shared
  components. Product adapters supply class slots, Lucide icons, translations,
  and the product-only drawer/FAB collision flag.
- Both products use the shared Command/Ctrl+K listener; command construction,
  execution, navigation, and copy remain product-owned.

## Dynamic behavior

1. A feature maps its DTO and permissions into product-neutral props.
2. The product adapter supplies localized labels, icons, route actions, and
   token mapping.
3. The shared component owns semantic DOM, keyboard/focus behavior, controlled
   state transitions, transient timers, and presentation-state rendering.
4. The feature performs mutations and maps success, failure, retry, and
   terminal state back into shared presentation props.
5. Session view navigation pushes the exact view URL; Back, Forward and reload
   restore it. Leaving Trace removes only its selected event coordinate.
6. Visual verification runs the same shared scene under both product token
   maps; consumer interaction tests verify adapter contracts.

For overlays, consumer validation additionally opens the real product surface:
Awaken's workspace menu and environment create dialog, and Oversight's
environment create dialog and environment detail drawer. This verifies the
product CSS adapter in addition to the isolated token scene.

Failure ownership follows the same boundary: the shared layer renders a typed
error/retry state, while products classify failures and execute retries.

## Migration priority

### Required maintenance

1. Reject new product-local behavior when a shared authority already exists;
   local files may translate classes, copy, icons, routes, or DTOs only.
2. Add both-token visual scenes for every new shared component family.
3. Keep Trace projections separate unless both products adopt the same event
   contract; reuse the shared leaf primitives instead of normalizing domain
   events into a synthetic common model.
4. Re-run the duplication search whenever either product adds a generic
   component or presentation-state hook.

### Product adapters that remain

- localized labels and tone-name translation;
- Lucide or product-generated icons;
- route/navigation callbacks;
- DTO-to-view-model conversion;
- application state, API calls, retries, and persistence.

### Explicitly deferred

- Generated entity artwork and prompt/hash policy remain in Oversight until a
  second product needs the same identity-generation contract.
- Trace event folding and usage accounting remain product-owned because their
  source events, consistency boundaries, and terminal outcomes differ.
- `ProgressList` remains product-owned until a second consumer demonstrates the
  same readiness-state contract. Oversight's current onboarding state is
  `complete | active | pending` and is not a generic linear stepper.
- A standalone `Stepper` and announcement system are not shared primitives.
  Products may compose `InlineNotice` for announcement presentation while
  retaining delivery, targeting, expiry, priority, and persistence.

## Completion gate

A row becomes complete only after both products have been searched for
overlapping implementations, all relevant callers use the authority or a thin
adapter, obsolete code/CSS is removed, interaction/build checks pass, and the
same scene has browser screenshots under Awaken and Oversight token maps.

The [repeatable gallery](../tests/visual/gallery.spec.ts) owns the executable
scene inventory under both demo token maps, including separate Dialog, Drawer,
Popover and confirmation baselines. Product browser journeys additionally verify
the actual consumer themes and placement.

## Agents, Workforce and Cloud consolidation (0.4.0)

Flow is the Workforce product; its repository/package identifiers remain stable.
All three consumers pin the same complete source-built npm archive, with no
expanded workspace copy or hand-assembled distribution modules. Agents removes its
local button, switch, segmented control, picker, card-body, skeleton and confirmation-provider wrappers and its
secret editor state machine. Copy, tone, schema localization, grid query state,
CardHeader composition and usage projections remain product adapters. The follow-up
removes the remaining generic notice recipe, moves all 55 notice call sites to
`InlineNotice`, and uses `TabNav` for Session URL navigation. Product-request
callbacks, pending state, error classification and alert/status roles remain local.
Workforce
removes its input, field, selector and generic state CSS recipes. Cloud uses
shared SelectField and the intrinsic DataTable layout, retaining its accessible
scroll region, organization switching, permissions and command state.

Static: features -> product adapters -> @awaken/ui -> private headless primitives;
product themes -> semantic tokens. Runtime: user input -> shared presentation
state/callback -> product mutation -> pending/error/success props. Shared controls
never persist credentials or run/retry product commands. Disabled/cancelled menu
actions remain open; enabled navigation closes. Secret modes emit intent only.

Reused unchanged: headless overlays, fields, field refs, grid state algorithms,
mobile cards, Markdown lifecycle and product domain owners. Modified: shared
recipes, package exports and the three consumer integrations. Newly added source
is limited to the recovered SuiteSwitcher authority and regression coverage;
no new domain service, theme system or parallel component framework is introduced.

## Awaken family consolidation (0.5.0)

The optional `brand` exports own the geometry and palettes migrated from
`awakenworks.com`. React consumers render `BrandMark`, Astro consumes the pure
brand API, and Vite injects a generated adaptive favicon. Agents uses A,
Workforce uses W (including directory and suite entrances), and Cloud uses the
Works master A with its own name. Product-local paths, text-A marks and favicon
sources are removed; the website's downloadable SVGs remain generated outputs.

The earlier static matrix's second product column is **Oversight**, not Workforce.
Workforce already uses shared `Tabs` in PackStudio and `TabNav` in
IssueViewNavigation; there is no Workforce `SurfaceTabs` implementation.
Workforce's remaining metadata recipes are recorded by their actual source
callers rather than inherited from the Oversight migration list.

## Family appearance consolidation (0.6.0)

`brand/family.css` is the shared light/dark palette, font, radius, status and
control-density owner. All four consumers map or directly use that contract.
`brand/appearance` is the single document-lifetime state owner: prepaint bootstrap,
React subscribers and native Astro selectors all use the same implementation.
Agents and website legacy preferences migrate into the canonical origin-local
key; Cloud and Workforce gain system/light/dark selection.

The appearance-phase artifact was `awaken-ui-0.6.0.tgz`, built from UI source
commit `5d25055`. Its SHA-256 is
`a1223f3bdf9536076ccce83fafc96a1f59099bf6062aa5e6a34b8c36f959b049`.
This artifact is superseded by the current 0.8.2 integration below; no distribution
module is patched after packaging.

Shared acceptance covers all four identities in both modes, long Chinese copy,
narrow layout, native controls, contrast, keyboard focus, storage failures and
cross-tab changes. Product browser checks cover actual control placement,
refresh and route continuity. The Chinese website docs header now wraps at narrow
widths; its search keeps an accessible name when visible text is hidden.

## Functional icons and responsive layout (0.7.0–0.8.2)

All four family consumers use `@awaken/ui/icons` or the pure `icons/data` export.
Lucide 0.468.0 is the single functional geometry source. Workforce removes its
separate `lucide-react` dependency; Agents removes handwritten search geometry
and character-based action icons; Astro uses a thin SVG-node renderer. Labels,
icon choices, command state and routing stay with the consumer. Product marks
remain distinct from functional icons: A for Works/Agents, O for Objects, W for
Workforce, and Works A beside the Cloud name.

The current immutable artifact is `awaken-ui-0.8.2.tgz`, built from committed
UI source `5d9d0fc`. SHA-256:
`cfb264e0bf554fa959908b33d301ceddd33c24681bbbd205c47bd95be71ea944`.
Agents, Workforce, Cloud and website pin the same archive and lockfile integrity.
Version 0.7.0 introduced the optional icons; 0.8.0 fixes responsive recipes.
Version 0.8.1 makes the existing EventItem marker slot exclusive: an empty slot
uses the default dot, while supplied icons/text get a transparent full-size slot.
This removes overlapping dots from Workforce setup without a consumer override
or a second timeline implementation; forced colors keeps the same distinction.
Version 0.8.2 aligns the custom slot with the title rather than stretching it
through the event body. Workforce removes its global 1.05rem SVG size override
so supplied setup icons use the shared 16px default. Consumer acceptance checks
the actual zero-Project setup precondition in an independent Workspace.

Static: `DescriptionList` owns native term/detail structure, columns and narrow
collapse. Workforce's Resource/schema renderer, Outcome fulfillment renderer,
Run trace formatter and Pack revision projections remain separate domain owners.
They now compose this same layout in Pack/Resource details, Fleet, Issue/Run
facts, Worklog results, Studio metrics and Outcome contracts. Their obsolete
metadata CSS and the unused whole-Workflow progress strip are removed. Product
CSS retains external placement and structured-value spans. Numeric page radii
now consume the family scale; circles/pills keep their semantic silhouettes.

Dynamic: translated long labels stay inside the tab strip. Arrow/Home/End keep
controlled tab selection and reveal keyboard focus; addressable links retain
native navigation. Optional-icon notices put actions below content on narrow
screens. Two/three-column descriptions collapse at 40rem without dropping zero,
false, missing or nested values. This introduces no API call, domain state,
persistence, retry or second theme controller.

Reused unchanged: shared React components, native details, domain queries and
mutations, Base UI focus behavior, canonical brand data, appearance controller.
Modified: responsive shared CSS, consumer icon/layout composition, local metric
aliases, existing gallery profile, browser assertions and screenshot provenance.
New mechanisms: none beyond the optional shared icon exports recorded above.

The gallery now loads the actual document-wide Awaken family stylesheet,
including portal contents; Oversight keeps its independent compatible token
profile. Shared validation passes 199 unit tests and 67 browser scenarios,
including long English/Chinese tabs, optional notice icons, responsive metadata,
all brand themes, keyboard focus, contrast, marker variants and forced colors.
Consumer acceptance
also covers real routes, command errors, loading, disabled actions and recovery.

Website Console captures come from the existing Agents browser inventory at
revision `cadf3816ab4003e977387be2f700ce03c0455e04`. Their local initial setup data
and Vite-rendered source are explicitly identified; they do not establish
customer activity, a deployed release or successful provider interoperability.
The website's existing brand document owns capture instructions and provenance.

Cross-repository acceptance uses the existing consumer suites: Agents Console
E2E and UI inventory, Workforce repository and browser gates, Cloud console E2E,
and website home/standalone/browser checks. These are local source and browser
checks; deployment and cross-origin account preference synchronization are not
part of this integration.

## Layered component catalog and selection matrix (0.24.1 → 0.29.0)

### 1. Subpath layer map

| Layer | Import path | Modules |
|---|---|---|
| **L0 Foundations** | `@awaken/ui/styles/contract.css`, `@awaken/ui/styles/{core,chat,glassbox,workbench,diff}.css`, `@awaken/ui/tokens/{contract,family}.json`, `@awaken/ui/brand/*`, `@awaken/ui/icons`, `@awaken/ui/motion`, `@awaken/ui/i18n`, `@awaken/ui/pure` | Semantic tokens (including typography/elevation/soft-tints & `[data-density="compact"]`), W3C DTCG JSON exports, layered CSS entrypoints, pure framework-agnostic utilities (`calendar`, `tree-view`, `data-grid`, `canvas-viewport`, `diff`, `redaction`, `citations`, `deadline`, `context-rows`), appearance controller, brand marks, Lucide functional icons, reduced-motion craft helpers, BCP-47 i18n engine |
| **L1 Headless** | `@awaken/ui/headless` | `useFrozenCommand`, `useHumanFieldProtection`, `useConfirmCard`, `useCopilotDock`, `useDraftHandoff`, `useAdaptiveDetailPanel`, `useMediaQuery`, `useTaskTrayController`, `useSearchField`, `useReplayTimeline`, `useDirtyOverlayGuard`, `useQueueKeys`, `useCommandPalette`, `useUnsavedChangesGuard`, `useCanvasViewport`, `session-drafts`, `diffStructuredObjects`, `redactSensitive`, `sanitizeCitationHref`, `verifyCitationsInText`, `orderContextRows`, `summarizeContextPanel`, `computeDeadlineStatus` |
| **L2 Core Primitives** | `@awaken/ui/core` (and `@awaken/ui`) | `Button`, `CopyButton`, `UiLabelsProvider`/`useUiLabels`, `Field`/`TextField`/`TextAreaField`/`SelectField`/`CheckboxField`/`Switch`/`SegmentedControl`/`CheckPicker`/`Combobox`/`MultiCombobox`/`DatePicker`/`DateRangePicker`/`SearchField`/`SecretField`/`SchemaForm`/`EditorForm`, `Dialog`/`DialogSurface`/`Drawer`/`FormDrawer`/`AlertDialog`/`ConfirmProvider`/`Popover`/`MenuPopover`/`DropdownMenu*`/`ContextMenu*`/`CommandPalette`/`Tooltip`/`TooltipProvider`, `Breadcrumbs`/`Tabs`/`TabNav`, `Badge`/`Chip`/`StatusPill`/`StatusDot`/`StatCard`/`DescriptionList`/`EventList`/`DataTable`/`DataGrid` (with `mode="server"`, row selection, column visibility & virtualization)/`TreeView`/`JsonInspector`/`DiffView`, `InlineNotice`/`ProblemNotice`/`DeadlineMeter`/`EmptyState`/`ErrorState`/`LoadingState`/`Skeleton`/`SurfaceGate`/`ToastProvider`/`TaskTrayProvider`/`StreamConnectionPill`, `Stack`/`Cluster`/`SplitPane`/`ResizableSplitPane`/`Accordion*`/`ToolbarRow`/`StickyActionBar`/`Card`/`Panel`/`SectionHeader`/`Toolbar`, `Avatar`/`Identity`/`IdentityCard` |
| **L3 AI Patterns** | `@awaken/ui/ai` | `ChatComposer`, `ChatMessageList`, `ChatMessage`, `ChatMarkdown`, `ToolCallCard`, `ToolCallGroup`, `ChatThinking`, `ReasoningBlock`, `ChatApproval`, `CopilotDock`, `ChatDraftHandoffBanner`, `VerifiedCitationBar` |
| **L3 Glass-Box Patterns** | `@awaken/ui/glassbox` | `ConfirmCard`, `InlineConfirmButton`, `TermHelp`, `LiveActivityGlyph`, `TruthfulMetric`, `GlassBoxPipelineRail`, `GlassBoxProposalCard`, `GlassBoxDependencyChain` |
| **L3 Workbench Patterns** | `@awaken/ui/workbench` | `DesignWorkbench`, `AuthoringGuide`, `AuthoringHeader`, `ContextPanel`, `ContextReturnBar`, `KeepAliveTabs`, `AdaptiveDetailPanel`, `ArtifactCanvasDock`, `CanvasViewport`, `EventReplayScrubber`, `StructuredDiff` |
| **L4 Suite Kits** | `@awaken/ui/suite` | `DelegationStamp`, `PersonalRuleCard`, `SuiteSwitcher` |
| **Tooling & Guardrails** | `@awaken/ui/testing`, `awaken-ui-codemod` CLI | Node/Vitest WCAG contrast (`parseColor`, `contrastRatio`, `checkContrastPairs`), token/hex boundary audit (`loadContractTokens`, `checkTokenUsage`), reduced-motion audit (`checkReducedMotion`), file-line ratchet (`checkFileLineLimits`); CLI codemod (`scripts/codemod-subpaths.mjs`) for subpath migration |

### 2. Developer & Designer pattern selection decision tree

Use this table during design reviews and PRs to select the single authoritative
primitive for each UX problem:

| UX Problem | When to choose | Canonical primitive | Anti-pattern to avoid |
|---|---|---|---|
| **Feedback** | `< 2s` transient confirmation | `ToastProvider` | Do not put long/uncertain retry flows in Toast |
| | `> 2s` async / cross-page / uncertain idempotent recovery | `TaskTrayProvider` | Do not block navigation with modal spinners |
| | Static contextual warning or tip | `InlineNotice` | Do not use Toast for persistent page warnings |
| | Recoverable failure with primary/secondary actions + diagnostic code | `ProblemNotice` | Never render raw backend `detail` strings into DOM |
| | Live SSE / polling / reconnect transport indicator | `StreamConnectionPill` | Never fake a static green "Live" dot during backoff |
| | Real backend deadline / freshness urgency (`dueAtMs`) | `DeadlineMeter` | Never invent fake countdowns when `dueAtMs` is absent |
| **Confirmation** | Low-risk accidental-click guard (two-step armed click) | `InlineConfirmButton` | Do not use for irreversible high-trust mutations |
| | Imperative one-shot yes/no confirmation from a click handler | `useConfirm` (`ConfirmProvider`) | Never use native `window.confirm` |
| | Declarative destructive confirmation with `impacts` list or custom body | `AlertDialog` | Do not duplicate `AlertDialog` with `DialogSurface` |
| | Lightweight approve/reject + note decision inside a chat transcript | `ChatApproval` | Do not put multi-branch proposals or field diffs into `ChatApproval` |
| | Multi-branch proposal or exception-first queue with settled receipt collapse | `GlassBoxProposalCard` | Do not hand-roll collapsible proposal cards |
| | High-trust mutation (Before→After diff, provenance, idempotent retry, role handoff) | `ConfirmCard` + `useFrozenCommand` | Do not regress back to plain confirmation dialogs |
| **AI Editing** | Selectable AI field-patch edits to an existing form/record | `AiPatchPreview` + `useAiPatchSession` | Do not overwrite human-edited fields without opt-in |
| | AI-generated standalone structured object inline inside chat | `InlineObjectCard` | Do not repurpose `AiPatchPreview` for object creation |
| **Containers & Forms** | Short focused decision or input | `Dialog` | Do not nest multi-pane authoring workbenches inside Dialog |
| | Searchable single-value selector (static or async options) | `Combobox` | Do not repurpose `CommandPalette` for inline form field selection |
| | Searchable multi-value selector with removable chips | `MultiCombobox` | Do not hand-roll tag inputs on top of raw `<input>` |
| | Single date or date-range selection (zero external date libs, explicit BCP 47 `Intl`) | `DatePicker` / `DateRangePicker` | Do not import `dayjs`/`date-fns` for basic calendar picking |
| | Action menu (toolbar overflow, row actions, right-click context menu, submenus) | `DropdownMenu*` / `ContextMenu*` | Do not misuse `Popover` for WAI-ARIA `role="menu"` action lists |
| | Collapsible stacked disclosure panels (FAQ, settings groups, inspector sections) | `Accordion*` | Do not hand-roll focus/ARIA disclosure stacks |
| | Draggable two-pane workbench splitter with keyboard & RTL support | `ResizableSplitPane` | Do not use `SplitPane` when users need pointer/keyboard resize |
| | Side form with unsaved-change protection & sticky submit footer | `FormDrawer` + `useDirtyOverlayGuard` | Do not use deprecated `EditorForm` for new side forms |
| | Responsive master-detail (inline split on wide screens, Drawer on narrow) | `AdaptiveDetailPanel` | Do not hide detail panels with `display: none` when a dock opens |
| | Inline split-pane artifact canvas (graphs, multi-file editors, traces) | `ArtifactCanvasDock` | Use `confirmDiscardOnClose` when `dirty` edits must be guarded |
| | Infinite 2D pan/zoom workbench surface (node graphs, diagrams, traces) | `CanvasViewport` + `useCanvasViewport` | Do not hand-roll wheel/pointer transform math per product |
| | Persistent cross-route AI companion | `CopilotDock` + `ChatDraftHandoffBanner` | Never silently overwrite an unsent user draft |
| | Sticky bottom submit/approval bar on mobile & long forms | `StickyActionBar` | Never overlap mobile bottom nav or `TaskTray` |
| **Tables, Trees & Badges** | Compact static or custom-grid ARIA table (`<div role="table">`) | `DataTable` | Do not add search/sort/pagination state to `DataTable` |
| | Full interactive native `<table>` with search, sorting, pagination, server mode, selection, column visibility, virtualization & mobile cards | `DataGrid` | Do not confuse `DataTable` as the base of `DataGrid` |
| | Hierarchical file/org/namespace explorer with WAI-ARIA keyboard & RTL traversal | `TreeView` | Do not nest clickable `<div>` lists without treeitem keyboard nav |
| | Compact numeric count or short tag | `Badge` | — |
| | Semantic lifecycle/health status indicator | `StatusPill` | Use `CoreUiTone` (`neutral|info|success|warning|danger`) |
| | Active filter token or tag with icon / `onRemove` button | `Chip` | Do not use `Chip` for static lifecycle statuses |
| **View Switching** | Shareable / bookmarkable URL sub-views | `TabNav` + router `<Outlet />` | Never replace URL routes with client-only tabs |
| | Local in-page panels (stateless) | `Tabs` | — |
| | Local in-page panels that must retain form drafts/filters while pausing hidden effects | `KeepAliveTabs` (React 19 `<Activity>`) | Do not keep full routed pages mounted globally |
| **Diff & Transparency** | Raw text / code / unified patch comparison | `DiffView` | Never expose unredacted secret values |
| | Structured object leaf-field diff (auto-redaction + Human/AI provenance) | `StructuredDiff` + `diffStructuredObjects` | — |
| | Dependency / readiness rail with blockers + attention-first groups | `ContextPanel` | Never mislabel failed reads as "disconnected" |
| | Lossless drill-down return with safe URL sanitization | `ContextReturnBar` | Never accept unsanitized `javascript:` return URLs |
| | Missing or unreported numeric metrics | `TruthfulMetric` | Never coerce `null`/`undefined` to `0` |
| | AI-generated record citations | `VerifiedCitationBar` | Never render unverified AI strings as clickable links |

### 3. Unified extension contracts & `1.0.0` deprecation list

- **Router links**: new components accept `renderLink?: (props) => ReactNode` (matching `ProblemNotice`, `TaskTray`, `SuiteSwitcher`, `ContextPanel`, `ContextReturnBar`, `VerifiedCitationBar`, `ArtifactCanvasDock`).
- **Styling customization**: new components expose `className`, `data-*` state hooks, and `--ui-*` semantic tokens; do not introduce new multi-slot `classes` dictionaries.
- **Deprecated for `1.0.0` removal**:
  - `FieldShell` → `Field`, `SelectFieldShell` → `SelectField`
  - `DialogSurface` → `Dialog` / `Drawer` / `AlertDialog`
  - `Toolbar` / `ToolbarLead` / `ToolbarSpacer` → `ToolbarRow` + `Cluster`
  - `Panel` / `PanelHeader` / `PanelBody` → `Card` or `AdaptiveDetailPanel`
  - `EditorForm` → `FormDrawer` or `Dialog` + native `<form>`
  - `LegacyUiTone` (`"agent" | "status" | "priority"`) → `CoreUiTone` (`"neutral" | "info" | "success" | "warning" | "danger"`)
  - Root L3/L4 re-exports in `@awaken/ui` → narrow subpaths (`@awaken/ui/ai`, `@awaken/ui/glassbox`, `@awaken/ui/workbench`, `@awaken/ui/suite`)

### 4. Shared responsive breakpoints & shell geometry contract

- **Narrow / Mobile (`< 48rem`)**: `>= 44×44px` coarse-pointer top chrome targets, optional 5-slot primary bottom navigation bar with single-line ellipsis labels, `StickyActionBar` / `TaskTray` / `Toast` elevated above `env(safe-area-inset-bottom)`.
- **Medium-wide Desktop (`72rem–105rem`, e.g. `1280×800` / `1440×900`)**: `CopilotDock` docks inline (`26rem`); `AdaptiveDetailPanel` yields to `forcePresentation="overlay"` so neither pane is squeezed or clipped.
- **Ultra-wide Desktop (`>= 105rem`)**: Navigation rail + main surface + `AdaptiveDetailPanel` + `CopilotDock` may coexist side-by-side.

