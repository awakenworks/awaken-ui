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
} from "./use-frozen-command.js";
export {
  canOverwriteField,
  filterProtectedAiPatch,
  useHumanFieldProtection,
  type HumanFieldPatchResult,
  type HumanFieldProtectionEntry,
} from "./use-human-field-protection.js";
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
} from "./confirm-card.js";
export {
  collectCitationTokens,
  sanitizeCitationHref,
  useVerifiedCitations,
  verifyCitationsInText,
  type CitationPattern,
  type VerifiedCitationItem,
} from "./verified-citations.js";
export {
  useAdaptiveDetailPanel,
  useMediaQuery,
  type AdaptivePresentation,
  type UseAdaptiveDetailPanelOptions,
  type UseAdaptiveDetailPanelResult,
} from "./adaptive-detail-panel.js";
export {
  useCopilotDock,
  useDraftHandoff,
  type IncomingDraftPrompt,
  type UseCopilotDockOptions,
  type UseCopilotDockResult,
  type UseDraftHandoffOptions,
  type UseDraftHandoffResult,
} from "./copilot-dock.js";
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
} from "./task-tray.js";
export {
  useCommandPalette,
  useCommandPaletteShortcut,
  type CommandPaletteState,
  type UseCommandPaletteOptions,
  type UseCommandPaletteShortcutOptions,
} from "./use-command-palette.js";
export {
  useUnsavedChangesGuard,
  type GuardedAction,
} from "./use-unsaved-changes-guard.js";
export { useChatDraft } from "./chat-draft.js";
export { isSensitiveKey, redactSensitive, type RedactionOptions } from "../pure/redact-sensitive.js";
export {
  useSearchField,
  type UseSearchFieldOptions,
  type UseSearchFieldResult,
} from "./search-field.js";
export {
  useQueueKeys,
  type UseQueueKeysOptions,
} from "./use-queue-keys.js";
export {
  clearSessionDraft,
  DEFAULT_SESSION_DRAFT_TTL_MS,
  peekSessionDraft,
  saveSessionDraft,
  takeSessionDraft,
  type SessionDraftOptions,
} from "../pure/session-drafts.js";
export {
  useReplayTimeline,
  type UseReplayTimelineOptions,
  type UseReplayTimelineResult,
} from "./event-replay.js";
export {
  diffStructuredObjects,
  type DiffStructuredOptions,
  type StructuredChange,
  type StructuredChangeKind,
} from "../pure/structured-diff.js";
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
} from "../pure/context-panel.js";
export {
  computeDeadlineStatus,
  formatDeadlineDuration,
  type ComputeDeadlineOptions,
  type DeadlineState,
  type DeadlineStatus,
} from "../pure/deadline-meter.js";
export {
  useDirtyOverlayGuard,
  type UseDirtyOverlayGuardOptions,
  type UseDirtyOverlayGuardResult,
} from "./form-drawer.js";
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
} from "./ai-patch.js";
export {
  useVoiceRecorder,
  type UseVoiceRecorderOptions,
  type UseVoiceRecorderResult,
  type VoiceRecorderError,
  type VoiceRecorderErrorCode,
  type VoiceRecorderStatus,
  type VoiceRecordingResult,
} from "./voice-recorder.js";
export {
  createCopilotConversationStore,
  useCopilotConversations,
  type CopilotConversationSnapshot,
  type CopilotConversationStore,
  type CopilotConversationSummary,
  type UseCopilotConversationsOptions,
  type UseCopilotConversationsResult,
} from "./copilot-conversations.js";
export {
  useCanvasViewport,
  type CanvasBounds,
  type CanvasTransform,
  type UseCanvasViewportOptions,
  type UseCanvasViewportResult,
} from "./canvas-viewport.js";
export {
  readCssCustomProperties,
  useResolvedCssTokens,
  type ResolveCssTokensOptions,
} from "./use-resolved-css-tokens.js";
export {
  useHistoryStack,
  type UseHistoryStackOptions,
  type UseHistoryStackResult,
} from "./use-history-stack.js";
export {
  useVisibilityInterval,
  type UseVisibilityIntervalOptions,
} from "./use-visibility-interval.js";
