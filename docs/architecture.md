# Architecture

`@awaken/ui` is the single owner of product-neutral React interaction
primitives shared by Awaken products.

Engineering rules that realize these boundaries are owned by
[development-standards.md](development-standards.md).
The live cross-repository inventory is
[component-matrix.md](component-matrix.md).

## Static boundary

```text
product feature -> product adapter -> @awaken/ui -> internal headless library
product tokens  ---------------------> --ui-* semantic token contract
product catalog -> @awaken/ui/i18n ----> Intl + document lang/direction
```

- Public components contain no product DTO, route, API, query, authorization,
  translated copy, or tenant vocabulary.
- Base UI is an internal implementation detail and is imported only through
  `src/internal/headless`.
- Components consume only the `--ui-*` semantic token contract.
- All published CSS entrypoints declare `@layer awaken.tokens, awaken.base, awaken.components;`
  so token defaults (`awaken.tokens`), icon base rules (`awaken.base`), and component
  recipes (`awaken.components`) yield cleanly to unlayered consumer rules without `!important`.
- Products choose their visual identity and map it to `--ui-*`. Awaken family
  products reuse the optional family palette; other consumers keep their own tokens.

## Dynamic boundary

The shared package owns DOM semantics, focus, keyboard interaction, portals,
dismissal, controlled component state, and transient UI state. A consuming
product owns the trigger, copy, authorization hint, domain draft, mutation,
retry, cache invalidation, and terminal result.

`revealAndFocus` owns explicit navigation to a caller-selected field or section.
It opens native disclosure ancestors and focuses the requested control (or the
first available form control inside a section, before links/actions), without animation or activation.
Hidden, inert, disabled and detached targets cannot receive focus. Products own
field-path resolution and call the helper only after their existing navigation
has revealed the destination; the helper never switches tabs, validates a
domain value, edits inputs, submits, retries or restores a modal's focus.
Dialog-selected navigation updates the existing `Dialog.restoreFocusTo` ref.
The same disclosure preparation resolves that destination during the engine's
final-focus callback, without focusing inert background content. The engine
alone performs focus after closing. Products do not add a focus timer, lifecycle
callback or competing restoration handler; ordinary dismissal retains its opener.

`ChatComposer` and its existing `useAutoGrowingComposer` hook own native
textarea measurement. Hidden mounted panes retain their draft and natural
one-row height rather than committing a zero measurement. The same helper
re-measures content when its observed inline size changes, including reveal
and viewport reflow; height-only notifications do not create a resize loop.
Unmount disconnects the observer. Measurement never submits, edits the draft,
focuses the input, or enters a product API. Consumers keep the same public props
and must not add local sizing or visibility controllers.

`ChatMessageList` owns the same follow/read decision for content mutations and
viewport resizing. A reader following the bottom remains there when the composer
grows or the viewport changes; a reader inspecting history retains their position
and the existing latest-message action. Hidden viewports do not replace that
decision. Native scrolling and a focusable log provide the keyboard path; all
observers disconnect on unmount. The composer owns its input padding and footer
layout, including its hint and actions. Products supply placement and copy,
without restoring the retired two-column input layout.
Native reflow scroll events use that preceding decision even if they arrive
before a resize notification. Explicit Latest jumps settle immediately, so
intermediate animation events cannot revoke following during another reflow.

`redactSensitive` owns product-neutral JSON presentation redaction. It clones
nested values, applies one normalized secret-key rule, masks URL userinfo and
secret query parameters, and accepts caller-declared sensitive paths. Products
own copy and field classification. Call it before deriving both summary targets
and detailed JSON. Original invocation data remains unchanged for authorization
and execution; redaction is not a permission check or a general free-text secret
scanner. `JsonInspector` never silently changes its caller's data.

`JsonInspector` reuses the one icon-only `CopyButton` and its clipboard feedback.
Caller-owned translated copy labels name the control and its tooltip; they do
not replace icon geometry with text in a square button. Disclosure remains
independent of copying and label changes, with no product transport effects.

`SchemaForm` owns one transient JSON-buffer collection for its fallback fields.
The same renderer supports form/source presentation and reports the combined
editing status through optional `onValidityChange`. JSON syntax and simple root
types come from the supplied Schema; full Schema/domain admission stays outside. Invalid text never
replaces caller data. Field edits refresh a valid source view; invalid buffers
survive ordinary rerenders and hidden mounted panes. Explicit array removal
remaps the remaining buffers with their rows, and unmount discards only local
editing state. Source/form changes retain unapplied errors. A valid replacement of a whole
value explicitly supersedes its nested buffers. This is not full JSON Schema or
domain validation: products keep their
existing admission, save and execution owners. Consumers must not add another
fallback parser or infer validity by querying component DOM.

Native text-input read-only presentation does not apply to interactive selects
merely because CSS `:read-only` matches them. Controls use caller-mapped semantic
colors in their presentation partition; disabled state remains independent.

An autofocused or conditionally mounted form can supply its exact opener through
`Dialog.restoreFocusTo`. The shared modal forwards that product-neutral element
reference to the existing headless focus owner; products do not add a focus
timer or trap. `DialogSurface` likewise delegates focus entry, containment and
return to that same engine instead of maintaining a document-level Tab handler
or a competing manual restoration path. A rejected close keeps the modal open;
the existing engine handles restoration only when the modal actually leaves.
All modal presentations share one private refusal adapter: a caller's explicit
`false` cancels the engine's transition instead of merely keeping controlled
`open` true after a close event has already changed focus bookkeeping. This
adds no event-detail type to the public contract and no separate focus owner.

Modal content also takes pointer precedence over background notifications. The
shared toast recipe derives its presentation from the shared modal viewports:
while a modal is mounted, notifications remain queued beneath its overlay and
cannot intercept its controls. Closing the last modal restores their ordinary
layer and actions. This adds no dialog state, dismissal handler or focus owner.

Feedback states retain one shared structural recipe. Empty/error blocks stack
caller-owned title, explanation and recovery action; existing status loading
rows remain compact. Neutral tone is not a row-layout decision. Translated and
unbroken content wraps within the state owner in either direction. Rendering
and resizing execute no recovery callback; native action activation reports
the same caller intent. Products neither copy this layout nor reinterpret it
as availability, permission or retry authority.

`DesignWorkbench` owns one transient rail preference and its mounted panes.
Products may choose an initially collapsed rail for focused manual editing;
omitting that optional input preserves the existing expanded default. Later
default-input changes do not override the user's choice. Controlled Describe
reveals the same rail without changing its retained preference; collapse uses
native hidden semantics without discarding inputs, conversations or test state.
The product still owns mode selection, availability and all command effects.
Workbench observes its actual available inline size, rather than assuming the
browser viewport equals the editor width. A caller may select one rail reading
width; when that rail and the main editor cannot fit, the original Drawer owns
the narrow-screen modal presentation. The rail remains one mounted component
across collapse, mode changes and resize. Drawer keeps one stable portal host
and moves that host between its inline slot and overlay destination, so a
container change cannot recreate a conversation or discard an uncontrolled draft.
The same headless owner handles modal focus, dismissal and restoration; products
must not attach a second assistant, focus trap or Escape listener.

Drawer defaults to its existing modal overlay. Optional `modal={false}` keeps a
non-modal retained editor operable without blocking background controls; Escape
then belongs only to the focused popup. Inline presentation defaults to a
persistent non-modal dock that ignores Escape/outside dismissal. An explicit
`inlineBehavior="dismissible"` uses the same headless owner for focus entry,
scoped Escape and the caller's return-focus ref, while keeping background work
interactive. It changes neither the portal nor the mounted children when the
presentation becomes an overlay. Nested confirmations retain their own Escape;
products do not add a document listener or manual restoration effect.
When an already-open dock becomes an overlay behind another modal, the existing
headless presentation helper reads a stable boolean from the open peer DOM
`aria-modal` boundary. It yields lower modality and outside dismissal while that boundary remains,
including transient body focus, and ignores hidden/closed retained peers.
Closed and non-requested-modal drawers have no boundary subscription. It never
records the higher popup as a lower return destination.
The same engine resumes the lower modal after confirmation closes. This is a
subscription to the existing focus/DOM boundary, not another modal-stack registry.
The same suspended presentation sits below the existing overlay layer and cannot
intercept pointer actions aimed at the higher modal. Moving its stable host does
not promote it over a confirmation through document order.
Queued confirmations are composed beside their caller content, so the engine's
structural nested state alone cannot describe this peer boundary. The adapter
does not duplicate that engine: only an already-open presentation transition
yields, and normal initial opening, focus trapping and final focus stay there.
`keepMounted` retains the same children while
closed, with native hidden semantics. These options own transient presentation
only; draft scopes, API state, permissions and commands stay with the caller.

## Optional internationalization engine

`@awaken/ui/i18n` is the one product-neutral owner of locale resolution,
fallback traversal, parameter interpolation, plural-category selection and
explicit `Intl` formatting. `@awaken/ui/i18n/react` adds the one React provider
contract for preference persistence, browser-language initialization,
cross-tab updates, and document `lang`/`dir` projection.

Products own the admitted locale registry, translation keys and catalogs,
default locale, storage-key namespace, domain terminology, and the placement of
the language selector. No product string ships in `@awaken/ui`. Catalogs are
passed as immutable product inputs or loaded from product-owned bundled modules.
The engine never generates translations or fetches a remote translation service.

`inspectTranslationCatalog` owns product-neutral structural admission of static
catalog fragments. It checks one owner per key, source key coverage, nonblank
copy, placeholder multiplicity, exact inline-code tokens and unexplained
translation-generator remnants. Products pass their English source and named
fragments, fix their own copy, and retain task/semantic translation tests. This
pure build/test tool returns diagnostics; it neither changes runtime fallback
nor certifies native-language meaning. Consumer-local copies of these checks
are removed on migration.

Static ownership is therefore:

```text
product locale registry + catalogs + copy
                 |
                 v
@awaken/ui/i18n (resolution, fallback, plural, formatting)
                 |
                 v
React context + document lang/dir + Intl output
```

One product instance owns a locale store shared by React subscriptions and
imperative validation/event messages. Rich message placeholders preserve React
nodes and user data; translated text is never interpreted as HTML. Consumers
subscribe through the product provider or its translation-update hook. The
context hook still requires its provider; standalone descriptor readers use
the configured product default until the provider initializes it.

At startup, the provider resolves an explicit initial locale, then a persisted
preference, then browser preferences, and finally the product default. A locale
change validates against the product registry, loads the admitted catalog,
updates in-memory state, applies
`lang` and `dir`, and best-effort persists the preference. A same-origin storage
event revalidates and applies the external value. The latest language request
wins; failed imports retain the current language and the caller-labelled
language selector exposes a retryable error. Neither outcome remounts views
or loses drafts. Blocked storage never blocks
rendering. A missing message follows the declared locale fallback chain and then
the default catalog; the caller-owned default message or key is the terminal
result. Formatting always receives the resolved locale explicitly. Invalid or
absent date data returns a caller-supplied unavailable marker; invalid formatter
configuration still raises a programming error.

## Optional frontend artifact build tool

`@awaken/ui/build/console-artifact` owns the Node build-time manifest writer
shared by product frontends. It accepts product/profile labels and a generated
API contract path from the consuming build; no product defaults are embedded.
It has no browser export, fetch, mounting decision, release provenance or UI
dependency-version policy. The frontend repository also owns the small
`awaken-ui-artifact` Rust reader in `crates/awaken-ui-artifact`, consumed by Rust
hosts as a pinned library. Foundation has no Console artifact responsibility.
Cross-language tests build real assets through the Node writer and load them
through this reader, including filenames whose locale and byte order differ.

The build enumerates regular assets, rejects symlinks and unsafe paths, hashes
paths in UTF-8 byte order, and writes the manifest only after all inputs have
validated. Products supply their API contract and profile admission policy.
The format contains version, opaque product/profile labels, asset digest and
API contract digest only. Source revision and dependency provenance belong to
release evidence. Version 2 rejects the retired version 1 format explicitly.

Digest encoding is SHA-256 over each sorted entry: unsigned 64-bit big-endian
UTF-8 path length, path bytes, unsigned 64-bit big-endian content length, then
content bytes. The manifest is excluded. Relative paths forbid backslashes,
colon, NUL, empty and dot components. This proves byte integrity at validation
time; it does not authenticate a publisher or prove API behavioral equivalence.
External asset directories must be deployed immutably for the serving process
lifetime. Browser startup and recovery remain with each product's frontend.

## Approval action presentation

`ChatApproval` uses the original native Button disabled behavior for its two
caller-owned decisions. Optional `approveDisabled` withholds approval while
retaining rejection and the note; pending still blocks both decisions and note
editing. Changing these inputs triggers no callback or note reset. Products own
request identity, review evidence, authorization, retry and all effects; this
presentation flag grants none of them.

## Read-only Markdown tasks

The existing Markdown renderer and sanitizer own generated task-list semantics.
After sanitization, native checkboxes retain their disabled and checked state.
Each name comes from its own sanitized list-item text, excluding nested lists;
empty markers expose no unnamed control. Rendering, pointer and keyboard input
perform no product task mutation. Product-specific interactive task editors
remain explicit callers with their own command authority, rather than inheriting
editable controls from model-generated Markdown.

## Duplication rule

Once a product migrates a responsibility to `@awaken/ui`, its local
implementation must be removed. Re-export shims are migration-only and must
have an explicit removal issue and expiry.

## Optional Awaken brand assets

`@awaken/ui/brand` owns the Awaken family geometry, surface palettes and SVG
serialization migrated from the website. It is framework-independent and has no
React, DOM, router or product API dependency. `@awaken/ui/brand/react` is the thin
React renderer of that same source; Astro consumes the pure export directly.
Cloud uses the Works master mark beside its own product name, not a fifth glyph.
These optional exports are separate from the product-neutral component entry.
They neither select domain icons nor inject a product theme into shared controls.
Products still own brand/theme selection and map their values to `--ui-*`.

At render/build time a caller selects a canonical mark (legacy route aliases only
normalize to existing marks) and surface. All browser, favicon and downloadable
outputs derive from the same geometry; unsupported input fails rather than
silently displaying another product. An explicit surface overrides the document
theme; automatic rendering follows document light/dark state, then system state
when the document has no selection. This introduces no persisted UI state.

## Family appearance

The optional `brand/family.css` owns the shared Awaken light/dark palette, local
font stacks, radii, status colors and density. It exposes `--aw-*` values and the
`--ui-*` mapping; product CSS owns page placement and domain-specific aliases.
The website maps the same values to its Tailwind vocabulary. Brand marks retain
their own identity palettes; action and status colors serve different purposes.

`brand/appearance` consolidates the former website and Agents theme decisions.
One controller per browser window owns the resolved mode and explicit preference.
A blocking head script initializes that same controller before paint; React
subscribes with `useSyncExternalStore`, and Astro uses native delegated controls.
System preference changes apply only in system mode. Explicit changes persist to
`awaken.theme`; storage events update other tabs on the same origin. Browser
storage cannot synchronize unrelated origins. Existing product keys migrate once
on initialization, only after the canonical write succeeds. Blocked storage
keeps a working in-memory preference and never prevents rendering.

No API, account, route, or authentication state enters this controller. Products
supply translated labels and choose where the native appearance control lives.

## Functional icons

Lucide 0.468.0 SVG nodes are the single functional geometry source, preserving
the icon set already used by Workforce. `icons/data` exports the admitted nodes
plus shared SVG attributes without React or DOM execution. `icons` exposes thin
React renderers of those same nodes. Astro renders the data directly. No local
path copies, icon font, emoji-based control, or second icon dependency is needed.

The package owns 16px defaults, 24-unit viewBox, 2-unit round strokes, decoration
semantics and ref forwarding. Consumers own icon choices, labels, placement and
state. A named icon is an image; an unnamed icon is hidden from assistive
technology. Icon-only controls still need a name on the control. Rendering is
pure: no requests, durable state, retries or command side effects occur.

## Motion and architectural craft primitives

`styles/contract.css` declares the shared motion timing tokens
(`--ui-ease-detent`, `--ui-duration-micro`, `--ui-duration-panel`,
`--ui-duration-reveal`) and decision accent (`--ui-color-decision`), and
`brand/family.css` maps the Awaken family detent curve
(`cubic-bezier(0.22, 1, 0.36, 1)`) and `--aw-decision` (`#5c43b2` / `#a392ff`)
onto them. Optional `@awaken/ui/brand/tokens` mirrors those exact palettes, font
stacks, and numeric Bezier points (`FAMILY_PALETTES`, `resolveFamilyPalette`,
`MOTION_TOKENS`, `FONT_STACKS`) as pure JS/TS data with zero React or DOM
dependencies so non-CSS renderers (Remotion book explainers, OG cards, and video
overlays) never hand-copy hex codes.

Optional `@awaken/ui/styles/motion.css` exports product-neutral craft recipes
(`.ui-rim-card`, `[data-ui-spotlight]` / `[data-ui-spotlight="surface"]`,
`.ui-specular-sweep`, `.ui-focus-group`, `.ui-xhair`, `.ui-blueprint-grid`,
`.ui-schematic-*`, `.ui-roll-link`, `.ui-underline-link`, `.ui-disclosure-icon`,
`.ui-kbd`, `[data-ui-reveal]`, `.ui-pulse-dot`, `.ui-pill-rail`/`.ui-pill-thumb`)
consuming only `--ui-*` tokens, with `prefers-reduced-motion` and
`forced-colors` guards. Optional `@awaken/ui/motion` exports pure,
framework-independent DOM helpers (`MOTION_TOKENS`, `formatShortcutKeys`,
`prefersReducedMotion`, `bindPointerSpotlight`, `positionSlidingPill`,
`triggerSpecularSweep`, `observeReveal`, `bindScrollChapters`) with zero React
or router dependencies and explicit teardown callbacks. Consumers own page
layout, copy, semantic color mapping, and domain state.

## Five-layer architecture and subpath exports (L0–L4)

To keep `@awaken/ui` navigable for both engineers and designers as shared
patterns grow, every module belongs to one of five strict layers. Dependencies
may only point **downward** (enforced automatically by
`scripts/check-boundaries.mjs`):

| Layer | Physical directory | Subpath entrypoint(s) | Ownership & neutrality contract |
|---|---|---|---|
| **L0 Foundations & Pure** | `src/styles/`, `src/pure/`, `src/brand/`, `src/icons/`, `src/motion/`, `src/i18n/` | `@awaken/ui/styles/contract.css`, `@awaken/ui/pure`, `@awaken/ui/brand/*`, `@awaken/ui/icons`, `@awaken/ui/motion`, `@awaken/ui/i18n` | Semantic CSS variables (`--ui-*`) wrapped in `@layer awaken.tokens` and bundled via LightningCSS, framework-agnostic zero-React pure TypeScript helpers (`@awaken/ui/pure`), theme/appearance bootstrap, Lucide SVG geometry, reduced-motion helpers, and zero-copy i18n engine. |
| **L1 Headless Logic** | `src/headless/` | `@awaken/ui/headless` | Pure TypeScript state machines, React hooks, redaction, diffing, and ordering utilities (`useFrozenCommand`, `useHumanFieldProtection`, `useSearchField`, `useReplayTimeline`, `useDirtyOverlayGuard`, `diffStructuredObjects`, `redactSensitive`, `sanitizeCitationHref`, `orderContextRows`, `computeDeadlineStatus`, etc.). **Zero CSS imports, zero JSX, zero visual components, zero router/API assumptions.** |
| **L2 Core Primitives** | `src/core/{primitives,forms,overlays,navigation,data,feedback,layout,surfaces,identity}/` | `@awaken/ui/core`, `@awaken/ui` (root) | 100% business-agnostic, brand-free building blocks. `@awaken/ui/core` explicitly excludes all L3/L4/brand/testing exports; `UiLabels` exposes `UiLabelsExtension` for downward-only TypeScript module augmentation by L3 layers. |
| **L3 Composite Patterns** | `src/ai/`, `src/glassbox/`, `src/workbench/` | `@awaken/ui/ai`, `@awaken/ui/glassbox`, `@awaken/ui/workbench` | Domain-neutral, multi-part interaction patterns grouped by capability (`CopilotDock`, `VerifiedCitationBar`, `ConfirmCard`, `TruthfulMetric`, `DesignWorkbench`, `ContextPanel`, `ContextReturnBar`, `KeepAliveTabs`, `AdaptiveDetailPanel`, `EventReplayScrubber`, `StructuredDiff`). Built strictly atop L0–L2. |
| **L4 Suite Kits** | `src/suite/` | `@awaken/ui/suite` | Patterns carrying Awaken-suite organizational or product-family semantics (`DelegationStamp`, `PersonalRuleCard`, `SuiteSwitcher`). Explicitly isolated so L2 core primitives stay 100% domain-neutral. |

**Backwards compatibility & `1.0.0` deprecation plan:** The root entrypoint `@awaken/ui` continues to
re-export L3/L4 symbols with `@deprecated` notices (scheduled for removal in `1.0.0`) so existing
consumers require zero breaking import changes. New product code and design specs should import from
the narrowest layer (`@awaken/ui/pure`, `@awaken/ui/core`, `@awaken/ui/headless`, `@awaken/ui/ai`,
`@awaken/ui/glassbox`, `@awaken/ui/workbench`, `@awaken/ui/suite`). `react` and `react-dom` are
optional in `peerDependenciesMeta` for non-React consumers.

**Quality & packaging gates:** `pnpm check:js` enforces TypeScript strict checks (`tsconfig.build.json`
browser isolation + `tsconfig.testing.json`), Biome linting (React hooks, a11y, `noReactForwardRef`),
LightningCSS bundling, W3C DTCG token parity & build (`scripts/build-tokens.mjs`), Vitest unit/contract
tests (unit tests co-located under `src/`, package/contract and Playwright Chromium+WebKit tests under
`tests/`), physical L0–L4 DAG boundaries (`scripts/check-boundaries.mjs`), public API surface
drift snapshotting (`pnpm check:api` against `api-surface.snapshot.json`), gzipped CSS/JS bundle
size budgets (`pnpm check:size`), and `publint --strict` + `@arethetypeswrong/cli` export resolution.
`crates/awaken-ui-artifact` runs independently via `pnpm test:artifact` and a separate CI job.

## Component neutrality and admission gate

Before adding or promoting any component into `@awaken/ui`, verify all four
questions:

1. **Multi-product reuse**: Do at least two products need this exact interaction
   contract? Single-product specializations stay in the product repository.
2. **Domain & protocol neutrality**: Strip every industry noun, backend DTO
   field, and HTTP status code from the name and props — does the component
   still read naturally?
   - Transport/HTTP status mapping (e.g. `401/403/409/422/503` → re-auth /
     handoff / refresh) belongs in product adapters; `@awaken/ui` owns only the
     pure `ProblemNotice` display shell.
   - Industry jargon like "SLA" becomes neutral `DeadlineMeter` (`dueAtMs` +
     `warnThresholdMs`).
   - Organizational delegation concepts stay isolated in `@awaken/ui/suite`.
3. **Design & i18n contract**: Uses only `--ui-*` tokens, logical CSS
   properties (`inline`/`block` for LTR+RTL), complete localizable `labels`
   overrides, zero router/network imports, and stays `<= 500` lines per file.
4. **Headless & verification contract**: Stateful behavior is split into an
   L1 headless module (`*-headless.ts`) with Cause/Effect Decision Table unit
   tests, keyboard/focus verification, and Playwright + `axe-core` WCAG 2A/2AA
   checks across narrow/wide and LTR/RTL viewports.

