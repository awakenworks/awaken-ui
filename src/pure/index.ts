/**
 * Layer 0.5 / Pure — Framework-agnostic pure TypeScript utilities and state helpers (`@awaken/ui/pure`).
 * Guaranteed zero `react`, `react-dom`, DOM framework, or visual UI runtime imports.
 * Safe to import in Node.js, Astro, Vue, Svelte, workers, or any non-React runtime.
 */
export {
  clearSessionDraft,
  DEFAULT_SESSION_DRAFT_TTL_MS,
  peekSessionDraft,
  saveSessionDraft,
  takeSessionDraft,
  type SessionDraftOptions,
} from "../hooks/session-drafts.js";
export {
  isSensitiveKey,
  redactSensitive,
  type RedactionOptions,
} from "../data/redact-sensitive.js";
export {
  diffStructuredObjects,
  type DiffStructuredOptions,
  type StructuredChange,
  type StructuredChangeKind,
} from "../data/structured-diff-headless.js";
export {
  computeDeadlineStatus,
  formatDeadlineDuration,
  type ComputeDeadlineOptions,
  type DeadlineState,
  type DeadlineStatus,
} from "../feedback/deadline-meter-headless.js";
export {
  orderContextRows,
  summarizeContextPanel,
  type ContextPanelAction,
  type ContextPanelBlocker,
  type ContextPanelGroup,
  type ContextPanelGroupError,
  type ContextPanelRow,
  type ContextPanelSummary,
  type ContextRowStatus,
} from "../surfaces/context-panel-headless.js";
export {
  collectCitationTokens,
  sanitizeCitationHref,
  verifyCitationsInText,
  type CitationPattern,
  type VerifiedCitationItem,
} from "../chat/verified-citations-pure.js";
export {
  canOverwriteField,
  filterProtectedAiPatch,
  type HumanFieldPatchResult,
  type HumanFieldProtectionEntry,
} from "../hooks/human-field-protection-pure.js";
export {
  deriveConfirmCardState,
  filterEffectiveDiffRows,
  toneForConfirmState,
  type ConfirmCardState,
  type ConfirmCardTone,
  type ConfirmDiffRow,
} from "../glassbox/confirm-card-pure.js";
export {
  clampTaskProgressPct,
  DEFAULT_TASK_TRAY_TIMINGS,
  selectVisibleTasks,
  type StartTaskInput,
  type TaskTrayApi,
  type TaskTrayEntry,
  type TaskTrayStatus,
  type TaskTrayTimings,
  type TaskTrayVisibleEntry,
  type UpdateTaskInput,
} from "../feedback/task-tray-pure.js";
export {
  buildPatchUndoSnapshot,
  computeInlineDiffSegments,
  isPatchBlocked,
  resolveInitialPatchSelection,
  stripBoundedContextBlock,
  type AiAssistPreset,
  type AiFieldPatch,
  type AiPatchGuardrail,
  type AiPatchGuardrailSeverity,
  type AiPatchProposal,
  type InlineDiffSegment,
  type InlineDiffSegmentKind,
} from "../ai/ai-patch-pure.js";
