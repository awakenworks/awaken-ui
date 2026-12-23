/**
 * Product-neutral headless primitives for Awaken UI.
 * Pure state machines, hooks, and domain-agnostic projections with zero CSS
 * classes, router imports, or product copy assumptions.
 */
export {
  useFrozenCommand,
  type FrozenCommandRecord,
  type FrozenCommandRecovery,
  type FrozenCommandStatus,
  type UseFrozenCommandOptions,
  type UseFrozenCommandResult,
} from "../hooks/use-frozen-command.js";
export {
  canOverwriteField,
  filterProtectedAiPatch,
  useHumanFieldProtection,
  type HumanFieldPatchResult,
  type HumanFieldProtectionEntry,
} from "../hooks/use-human-field-protection.js";
export {
  deriveConfirmCardState,
  filterEffectiveDiffRows,
  toneForConfirmState,
  useConfirmCard,
  type ConfirmCardState,
  type ConfirmCardTone,
  type ConfirmDiffRow,
  type UseConfirmCardOptions,
  type UseConfirmCardResult,
} from "../glassbox/confirm-card-headless.js";
export {
  collectCitationTokens,
  sanitizeCitationHref,
  useVerifiedCitations,
  verifyCitationsInText,
  type CitationPattern,
  type VerifiedCitationItem,
} from "../chat/verified-citations-headless.js";
export {
  useAdaptiveDetailPanel,
  useMediaQuery,
  type AdaptivePresentation,
  type UseAdaptiveDetailPanelOptions,
  type UseAdaptiveDetailPanelResult,
} from "../overlays/adaptive-detail-panel-headless.js";
export {
  useCopilotDock,
  useDraftHandoff,
  type IncomingDraftPrompt,
  type UseCopilotDockOptions,
  type UseCopilotDockResult,
  type UseDraftHandoffOptions,
  type UseDraftHandoffResult,
} from "../chat/copilot-dock-headless.js";
export {
  clampTaskProgressPct,
  DEFAULT_TASK_TRAY_TIMINGS,
  selectVisibleTasks,
  useTaskTrayController,
  type StartTaskInput,
  type TaskTrayApi,
  type TaskTrayEntry,
  type TaskTrayStatus,
  type TaskTrayTimings,
  type TaskTrayVisibleEntry,
  type UpdateTaskInput,
} from "../feedback/task-tray-headless.js";
export {
  useCommandPalette,
  useCommandPaletteShortcut,
  type CommandPaletteState,
  type UseCommandPaletteOptions,
  type UseCommandPaletteShortcutOptions,
} from "../hooks/use-command-palette.js";
export {
  useUnsavedChangesGuard,
  type GuardedAction,
} from "../hooks/use-unsaved-changes-guard.js";
export { useChatDraft } from "../chat/draft.js";
export { isSensitiveKey, redactSensitive, type RedactionOptions } from "../data/redact-sensitive.js";
export {
  useSearchField,
  type UseSearchFieldOptions,
  type UseSearchFieldResult,
} from "../forms/search-field-headless.js";
export {
  useQueueKeys,
  type UseQueueKeysOptions,
} from "../hooks/use-queue-keys.js";
export {
  clearSessionDraft,
  DEFAULT_SESSION_DRAFT_TTL_MS,
  peekSessionDraft,
  saveSessionDraft,
  takeSessionDraft,
  type SessionDraftOptions,
} from "../hooks/session-drafts.js";
export {
  useReplayTimeline,
  type UseReplayTimelineOptions,
  type UseReplayTimelineResult,
} from "../data/event-replay-headless.js";
export {
  diffStructuredObjects,
  type DiffStructuredOptions,
  type StructuredChange,
  type StructuredChangeKind,
} from "../data/structured-diff-headless.js";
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
  computeDeadlineStatus,
  formatDeadlineDuration,
  type ComputeDeadlineOptions,
  type DeadlineState,
  type DeadlineStatus,
} from "../feedback/deadline-meter-headless.js";
export {
  useDirtyOverlayGuard,
  type UseDirtyOverlayGuardOptions,
  type UseDirtyOverlayGuardResult,
} from "../overlays/form-drawer-headless.js";
export {
  buildPatchUndoSnapshot,
  computeInlineDiffSegments,
  isPatchBlocked,
  resolveInitialPatchSelection,
  stripBoundedContextBlock,
  useAiPatchSession,
  type AiAssistPreset,
  type AiFieldPatch,
  type AiPatchGuardrail,
  type AiPatchGuardrailSeverity,
  type AiPatchProposal,
  type AiPatchSessionStatus,
  type AiPatchUndoSnapshot,
  type InlineDiffSegment,
  type InlineDiffSegmentKind,
  type UseAiPatchSessionOptions,
  type UseAiPatchSessionResult,
} from "../ai/ai-patch-headless.js";
export {
  useVoiceRecorder,
  type UseVoiceRecorderOptions,
  type UseVoiceRecorderResult,
  type VoiceRecorderError,
  type VoiceRecorderErrorCode,
  type VoiceRecorderStatus,
  type VoiceRecordingResult,
} from "../chat/voice-recorder-headless.js";
export {
  useCopilotConversations,
  type CopilotConversationSummary,
  type UseCopilotConversationsOptions,
  type UseCopilotConversationsResult,
} from "../chat/copilot-conversations-headless.js";
