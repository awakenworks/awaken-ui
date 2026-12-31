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
} from "./session-drafts.js";
export {
  isSensitiveKey,
  redactSensitive,
  type RedactionOptions,
} from "./redact-sensitive.js";
export {
  diffStructuredObjects,
  type DiffStructuredOptions,
  type StructuredChange,
  type StructuredChangeKind,
} from "./structured-diff.js";
export {
  computeDeadlineStatus,
  formatDeadlineDuration,
  type ComputeDeadlineOptions,
  type DeadlineState,
  type DeadlineStatus,
} from "./deadline-meter.js";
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
} from "./context-panel.js";
export {
  collectCitationTokens,
  sanitizeCitationHref,
  verifyCitationsInText,
  type CitationPattern,
  type VerifiedCitationItem,
} from "./verified-citations.js";
export {
  canOverwriteField,
  filterProtectedAiPatch,
  type HumanFieldPatchResult,
  type HumanFieldProtectionEntry,
} from "./human-field-protection.js";
export {
  deriveConfirmCardState,
  filterEffectiveDiffRows,
  toneForConfirmState,
  type ConfirmCardState,
  type ConfirmCardTone,
  type ConfirmDiffRow,
} from "./confirm-card.js";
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
} from "./task-tray.js";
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
} from "./ai-patch.js";
export {
  collectExpandableTreeIds,
  flattenVisibleTree,
  type FlattenedTreeNode,
  type TreeNodeData,
} from "./tree-view.js";
export {
  addDaysIso,
  addMonthsYearMonth,
  buildMonthGrid,
  formatDisplayDate,
  formatIsoDate,
  formatMonthHeading,
  getWeekdayLabels,
  isDateInRange,
  isDateOutOfBounds,
  parseIsoDate,
  type CalendarDayCell,
  type DateRangeValue,
} from "./calendar.js";
export {
  computeVirtualWindow,
  toggleAllSelectionKeys,
  toggleSelectionKey,
  type VirtualWindow,
  type VirtualWindowInput,
} from "./data-grid.js";
export {
  canvasToScreenPoint,
  clampCanvasZoom,
  DEFAULT_CANVAS_TRANSFORM,
  fitCanvasBounds,
  panCanvasTransform,
  screenToCanvasPoint,
  zoomCanvasAroundPoint,
  type CanvasBounds,
  type CanvasPoint,
  type CanvasTransform,
} from "./canvas-viewport.js";
export {
  ALL_CANVAS_RESIZE_HANDLES,
  computePointsBounds,
  computePolygonMidpoints,
  getBoundsHandles,
  resizeBoundsFromHandle,
  snapCanvasPoint,
  type CanvasBoundsHandlePosition,
  type CanvasResizeHandle,
  type CanvasSnapOptions,
  type CanvasSnapResult,
  type CanvasSnapTarget,
  type ResizeBoundsOptions,
} from "./canvas-handles.js";
export {
  canRedoHistory,
  canUndoHistory,
  createHistoryStack,
  pushHistory,
  redoHistory,
  replacePresentHistory,
  resetHistory,
  undoHistory,
  type CreateHistoryStackOptions,
  type HistoryStack,
  type PushHistoryOptions,
} from "./history-stack.js";
