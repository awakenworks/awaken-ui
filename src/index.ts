export {
  Button,
  type ButtonProps,
  type ButtonSize,
  type ButtonVariant,
} from "./primitives/button.js";
export { CopyButton, type CopyButtonProps } from "./primitives/copy-button.js";
export { UiLabelsProvider, useUiLabels, type AiAssistUiLabels, type ArtifactCanvasUiLabels, type AttachmentsUiLabels, type CopilotDockUiLabels, type InlineObjectUiLabels, type UiLabels, type UiLabelsProviderProps } from "./primitives/ui-labels.js";
export {
  Dialog,
  type DialogClasses,
  type DialogProps,
  type OverlaySize,
} from "./overlays/dialog.js";
export {
  DialogSurface,
  type DialogSurfaceProps,
} from "./overlays/dialog-surface.js";
export {
  Drawer,
  type DrawerClasses,
  type DrawerProps,
  type DrawerSide,
  type DrawerSize,
} from "./overlays/drawer.js";
export {
  AlertDialog,
  type AlertDialogClasses,
  type AlertDialogImpact,
  type AlertDialogProps,
} from "./overlays/alert-dialog.js";
export {
  ConfirmProvider,
  useConfirm,
  type Confirm,
  type ConfirmRequest,
} from "./overlays/confirm-provider.js";
export {
  MenuPopover,
  Popover,
  type MenuPopoverProps,
  type PopoverPlacement,
  type PopoverProps,
  type PopoverRole,
} from "./overlays/popover.js";
export {
  CommandPalette,
  defaultFilterCommandPaletteItems,
  type CommandPaletteItem,
  type CommandPaletteLabels,
  type CommandPaletteProps,
} from "./overlays/command-palette.js";
export {
  Tooltip,
  TooltipProvider,
  type TooltipAlign,
  type TooltipProps,
  type TooltipProviderProps,
  type TooltipSide,
} from "./overlays/tooltip.js";
export {
  ToastProvider,
  useToast,
  type ToastApi,
  type ToastAction,
  type ToastProviderProps,
  type ToastRequest,
  type ToastTone,
} from "./feedback/toast.js";
export {
  Avatar,
  AvatarGroup,
  initialsOf,
  type AvatarClasses,
  type AvatarGroupProps,
  type AvatarProps,
  type AvatarSize,
} from "./identity/avatar.js";
export {
  Identity,
  IdentityCard,
  type IdentityCardProps,
  type IdentityProps,
} from "./identity/identity.js";
/** @deprecated Import AI chat primitives from "@awaken/ui/ai" instead. */
export {
  ChatComposer,
  isComposerSubmitShortcut,
  resizeComposerToContent,
  useAutoGrowingComposer,
  type ChatComposerProps,
  type ChatComposerSendMode,
} from "./chat/composer.js";
/** @deprecated Import from "@awaken/ui/ai" instead. */
export {
  ChatMessageList,
  CHAT_STICK_THRESHOLD,
  isNearChatBottom,
  type ChatMessageListProps,
} from "./chat/message-list.js";
/** @deprecated Import from "@awaken/ui/ai" instead. */
export {
  ChatMessage,
  formatChatTime,
  type ChatMessageProps,
} from "./chat/message.js";
/** @deprecated Import from "@awaken/ui/ai" instead. */
export {
  ToolCallCard,
  ToolCallGroup,
  aggregateToolCallTone,
  type ToolCallCardProps,
  type ToolCallGroupProps,
  type ToolCallLabels,
} from "./chat/tool-call.js";
/** @deprecated Import from "@awaken/ui/ai" instead. */
export {
  ChatThinking,
  ReasoningBlock,
  type ChatThinkingProps,
  type ReasoningBlockProps,
} from "./chat/status.js";
/** @deprecated Import from "@awaken/ui/ai" instead. */
export { ChatApproval, type ChatApprovalProps } from "./chat/approval.js";
/** @deprecated Import from "@awaken/ui/ai" instead. */
export { useChatDraft } from "./chat/draft.js";
/** @deprecated Import from "@awaken/ui/ai" instead. */
export type {
  ChatMessageView,
  ChatRole,
  ToolCallTone,
  ToolCallView,
} from "./chat/model.js";
/** @deprecated Import from "@awaken/ui/ai" instead. */
export {
  ChatMarkdown,
  hasMarkdown,
  renderSafeMarkdown,
  type ChatMarkdownProps,
} from "./chat/markdown.js";
export {
  Card,
  CardBody,
  CardFooter,
  CardHeader,
} from "./surfaces/card.js";
export {
  Field,
  Field as FieldShell,
  CheckboxField,
  SelectField,
  SelectField as SelectFieldShell,
  TextAreaField,
  TextField,
  type FieldContext,
  type FieldProps,
} from "./forms/field.js";
export {
  CheckPicker,
  type CheckPickerClasses,
  type CheckPickerOption,
  type CheckPickerProps,
} from "./forms/check-picker.js";
export { Combobox, defaultFilterComboboxOption, type ComboboxLabels, type ComboboxOption, type ComboboxProps } from "./forms/combobox.js";
export {
  EditorForm,
  type EditorFormClasses,
  type EditorFormProps,
} from "./forms/editor-form.js";
export { revealAndFocus } from "./forms/reveal-and-focus.js";
export {
  SchemaForm,
  stringControlForSchema,
  type JsonSchema,
  type SchemaFormClasses,
  type SchemaFormLabels,
  type SchemaFormProps,
} from "./forms/schema-form.js";
export {
  SecretField,
  type SecretFieldClasses,
  type SecretFieldLabels,
  type SecretFieldProps,
  type SecretIntent,
  type SecretMode,
} from "./forms/secret-field.js";
export { Switch, type SwitchProps } from "./forms/switch.js";
export {
  SegmentedControl,
  type SegmentedControlOption,
  type SegmentedControlProps,
} from "./forms/segmented-control.js";
export {
  Tabs,
  TabList,
  Tab,
  TabPanel,
  type TabsProps,
  type TabsActivationMode,
  type TabsOrientation,
  type TabProps,
  type TabPanelProps,
} from "./navigation/tabs.js";
export {
  TabNav,
  TabNavItem,
  type TabNavProps,
  type TabNavItemProps,
} from "./navigation/tab-nav.js";
export {
  Breadcrumbs,
  BreadcrumbItem,
  type BreadcrumbsProps,
  type BreadcrumbItemProps,
} from "./navigation/breadcrumbs.js";
export {
  Badge,
  Chip,
  StatusPill,
  type BadgeProps,
  type ChipProps,
  type UiTone,
} from "./data/badge.js";
export {
  DescriptionList,
  DescriptionItem,
  DescriptionTerm,
  DescriptionDetails,
  type DescriptionListProps,
} from "./data/description-list.js";
export {
  EventList,
  EventItem,
  EventTime,
  type EventListProps,
  type EventItemProps,
} from "./data/event-list.js";
export {
  DataTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "./data/table.js";
export {
  DataGrid,
  type DataGridClasses,
  type DataGridColumn,
  type DataGridLabels,
  type DataGridProps,
  type DataGridState,
} from "./data/grid.js";
export {
  JsonInspector,
  type JsonInspectorClasses,
  type JsonInspectorLabels,
  type JsonInspectorProps,
} from "./data/json-inspector.js";
export {
  DiffView,
  computeLineDiff,
  parseUnifiedDiff,
  type DiffAnnotation,
  type DiffLineKind,
  type DiffRow,
  type DiffViewLabels,
  type DiffViewProps,
} from "./data/diff-view.js";
export {
  Cluster,
  SplitPane,
  Stack,
  ToolbarRow,
} from "./layout/layout.js";
export {
  useUnsavedChangesGuard,
  type GuardedAction,
} from "./hooks/use-unsaved-changes-guard.js";
export {
  useCommandPalette,
  useCommandPaletteShortcut,
  type CommandPaletteState,
  type UseCommandPaletteOptions,
  type UseCommandPaletteShortcutOptions,
} from "./hooks/use-command-palette.js";
export {
  Panel,
  PanelBody,
  PanelHeader,
  type PanelProps,
} from "./surfaces/panel.js";
export {
  SectionHeader,
  type SectionHeaderProps,
} from "./surfaces/section-header.js";
/** @deprecated Import workbench patterns from "@awaken/ui/workbench" instead. */
export {
  AuthoringGuide,
  AuthoringHeader,
  DesignWorkbench,
  type AuthoringGuideProps,
  type AuthoringGuideStep,
  type AuthoringHeaderProps,
  type DesignWorkbenchLabels,
  type DesignWorkbenchMode,
  type DesignWorkbenchProps,
} from "./surfaces/authoring.js";
export {
  Toolbar,
  ToolbarLead,
  ToolbarSpacer,
} from "./surfaces/toolbar.js";
export { StatusDot, type StatusDotProps } from "./data/status-dot.js";
export {
  StatCard,
  StatGrid,
  type StatCardProps,
  type StatTone,
} from "./data/stat-card.js";
export {
  EmptyState,
  ErrorState,
  LoadingRow,
  LoadingState,
  Skeleton,
  SkeletonList,
  SurfaceGate,
  type GateQuery,
  type StateAction,
  type StateProps,
  type SurfaceGateProps,
} from "./feedback/state.js";
export {
  InlineNotice,
  type InlineNoticeProps,
  type InlineNoticeTone,
} from "./feedback/inline-notice.js";

/** @deprecated Import suite patterns from "@awaken/ui/suite" instead. */
export { SuiteSwitcher, type SuiteSwitcherDestination, type SuiteSwitcherLinkProps, type SuiteSwitcherProduct, type SuiteSwitcherProps } from "./navigation/suite-switcher.js";
export { isSensitiveKey, redactSensitive, type RedactionOptions } from "./data/redact-sensitive.js";
/** @deprecated Import glassbox patterns from "@awaken/ui/glassbox" instead. */
export {
  InlineConfirmButton,
  type InlineConfirmButtonProps,
} from "./glassbox/inline-confirm-button.js";
/** @deprecated Import from "@awaken/ui/glassbox" instead. */
export {
  TermHelp,
  type TermHelpLabels,
  type TermHelpProps,
} from "./glassbox/term-help.js";
/** @deprecated Import from "@awaken/ui/glassbox" instead. */
export {
  GlassBoxPipelineRail,
  type GlassBoxPipelineRailLabels,
  type GlassBoxPipelineRailProps,
  type GlassBoxPipelineStage,
  type GlassBoxStageState,
} from "./glassbox/pipeline-rail.js";
/** @deprecated Import from "@awaken/ui/glassbox" instead. */
export {
  GlassBoxProposalCard,
  type GlassBoxDecisionBranch,
  type GlassBoxProposalCardProps,
  type GlassBoxProposalLabels,
  type GlassBoxProposalStatus,
  type GlassBoxTone,
} from "./glassbox/proposal-card.js";
/** @deprecated Import from "@awaken/ui/glassbox" instead. */
export {
  GlassBoxDependencyChain,
  type GlassBoxDependencyChainLabels,
  type GlassBoxDependencyChainProps,
  type GlassBoxDependencyNode,
} from "./glassbox/dependency-chain.js";
/** @deprecated Import suite patterns from "@awaken/ui/suite" instead. */
export {
  DelegationStamp,
  type DelegationExecutionState,
  type DelegationStampLabels,
  type DelegationStampProps,
  type DelegationStampStateCopy,
} from "./glassbox/delegation-stamp.js";
/** @deprecated Import suite patterns from "@awaken/ui/suite" instead. */
export {
  PersonalRuleCard,
  type PersonalRuleCardLabels,
  type PersonalRuleCardProps,
  type PersonalRuleMode,
} from "./glassbox/personal-rule-card.js";

/** @deprecated Import from "@awaken/ui/glassbox" instead. */
export { ConfirmCard, type ConfirmCardLabels, type ConfirmCardProps, type ConfirmCardState, type ConfirmDiffRow } from "./glassbox/confirm-card.js";
export { deriveConfirmCardState, filterEffectiveDiffRows, toneForConfirmState, useConfirmCard, type ConfirmCardTone, type UseConfirmCardOptions, type UseConfirmCardResult } from "./glassbox/confirm-card-headless.js";
export { useFrozenCommand, type FrozenCommandRecord, type FrozenCommandRecovery, type FrozenCommandStatus, type UseFrozenCommandOptions, type UseFrozenCommandResult } from "./hooks/use-frozen-command.js";
export { canOverwriteField, filterProtectedAiPatch, useHumanFieldProtection, type HumanFieldPatchResult, type HumanFieldProtectionEntry } from "./hooks/use-human-field-protection.js";
/** @deprecated Import from "@awaken/ui/ai" instead. */
export { VerifiedCitationBar, type VerifiedCitationBarProps, type VerifiedCitationLabels, type VerifiedCitationLinkProps } from "./chat/verified-citations.js";
export { collectCitationTokens, sanitizeCitationHref, useVerifiedCitations, verifyCitationsInText, type CitationPattern, type VerifiedCitationItem } from "./chat/verified-citations-headless.js";
/** @deprecated Import from "@awaken/ui/workbench" instead. */
export { AdaptiveDetailPanel, type AdaptiveDetailPanelProps } from "./overlays/adaptive-detail-panel.js";
export { useAdaptiveDetailPanel, useMediaQuery, type AdaptivePresentation, type UseAdaptiveDetailPanelOptions, type UseAdaptiveDetailPanelResult } from "./overlays/adaptive-detail-panel-headless.js";
/** @deprecated Import from "@awaken/ui/ai" instead. */
export { ChatDraftHandoffBanner, CopilotDock, type ChatDraftHandoffBannerProps, type ChatDraftHandoffLabels, type CopilotDockLabels, type CopilotDockProps } from "./chat/copilot-dock.js";
export { useCopilotDock, useDraftHandoff, type IncomingDraftPrompt, type UseCopilotDockOptions, type UseCopilotDockResult, type UseDraftHandoffOptions, type UseDraftHandoffResult } from "./chat/copilot-dock-headless.js";
export { TaskTray, TaskTrayProvider, useTaskTray, type TaskTrayLabels, type TaskTrayLinkProps, type TaskTrayProps, type TaskTrayProviderProps } from "./feedback/task-tray.js";
export { clampTaskProgressPct, DEFAULT_TASK_TRAY_TIMINGS, selectVisibleTasks, useTaskTrayController, type StartTaskInput, type TaskTrayApi, type TaskTrayEntry, type TaskTrayStatus, type TaskTrayTimings, type TaskTrayVisibleEntry, type UpdateTaskInput } from "./feedback/task-tray-headless.js";
export { SearchField, type SearchFieldLabels, type SearchFieldProps } from "./forms/search-field.js";
export { useSearchField, type UseSearchFieldOptions, type UseSearchFieldResult } from "./forms/search-field-headless.js";
/** @deprecated Import from "@awaken/ui/glassbox" instead. */
export { LiveActivityGlyph, TruthfulMetric, type LiveActivityGlyphLabels, type LiveActivityGlyphProps, type TruthfulMetricProps } from "./glassbox/truthful-status.js";
export { useQueueKeys, type UseQueueKeysOptions } from "./hooks/use-queue-keys.js";
export { clearSessionDraft, DEFAULT_SESSION_DRAFT_TTL_MS, peekSessionDraft, saveSessionDraft, takeSessionDraft, type SessionDraftOptions } from "./hooks/session-drafts.js";
/** @deprecated Import from "@awaken/ui/workbench" instead. */
export { EventReplayScrubber, type EventReplayLabels, type EventReplayScrubberProps, type ReplayTimelineStep } from "./data/event-replay.js";
export { useReplayTimeline, type UseReplayTimelineOptions, type UseReplayTimelineResult } from "./data/event-replay-headless.js";
export { StreamConnectionPill, type StreamConnectionLabels, type StreamConnectionPillProps, type StreamConnectionStatus } from "./feedback/stream-connection-pill.js";
/** @deprecated Import from "@awaken/ui/workbench" instead. */
export { StructuredDiff, type StructuredDiffLabels, type StructuredDiffProps, type StructuredDiffProvenance } from "./data/structured-diff.js";
export { diffStructuredObjects, type DiffStructuredOptions, type StructuredChange, type StructuredChangeKind } from "./data/structured-diff-headless.js";
/** @deprecated Import from "@awaken/ui/workbench" instead. */
export {
  ContextPanel,
  orderContextRows,
  summarizeContextPanel,
  type ContextPanelAction,
  type ContextPanelBlocker,
  type ContextPanelGroup,
  type ContextPanelGroupError,
  type ContextPanelLabels,
  type ContextPanelLinkProps,
  type ContextPanelProps,
  type ContextPanelRow,
  type ContextPanelSummary,
  type ContextRowStatus,
} from "./surfaces/context-panel.js";
/** @deprecated Import from "@awaken/ui/workbench" instead. */
export { ContextReturnBar, type ContextReturnBarLabels, type ContextReturnBarProps, type ContextReturnLinkProps } from "./navigation/context-return-bar.js";
/** @deprecated Import from "@awaken/ui/workbench" instead. */
export { KeepAliveTabs, type KeepAliveTabItem, type KeepAliveTabsProps } from "./navigation/keep-alive-tabs.js";
export {
  ProblemNotice,
  type ProblemNoticeAction,
  type ProblemNoticeLabels,
  type ProblemNoticeLinkProps,
  type ProblemNoticeProps,
  type ProblemNoticeSeverity,
} from "./feedback/problem-notice.js";
export {
  DeadlineMeter,
  computeDeadlineStatus,
  formatDeadlineDuration,
  type ComputeDeadlineOptions,
  type DeadlineMeterLabels,
  type DeadlineMeterProps,
  type DeadlineState,
  type DeadlineStatus,
} from "./feedback/deadline-meter.js";
export {
  StickyActionBar,
  type StickyActionBarPlacement,
  type StickyActionBarProps,
} from "./layout/sticky-action-bar.js";
export {
  FormDrawer,
  useDirtyOverlayGuard,
  type FormDrawerLabels,
  type FormDrawerProps,
  type UseDirtyOverlayGuardOptions,
  type UseDirtyOverlayGuardResult,
} from "./overlays/form-drawer.js";
export { buildPatchUndoSnapshot, computeInlineDiffSegments, resolveInitialPatchSelection, stripBoundedContextBlock, useAiPatchSession, type AiAssistPreset, type AiFieldPatch, type AiPatchProposal, type AiPatchSessionStatus, type AiPatchUndoSnapshot, type InlineDiffSegment, type InlineDiffSegmentKind, type UseAiPatchSessionOptions, type UseAiPatchSessionResult } from "./ai/ai-patch-headless.js";
export { useVoiceRecorder, type UseVoiceRecorderOptions, type UseVoiceRecorderResult, type VoiceRecorderError, type VoiceRecorderErrorCode, type VoiceRecorderStatus, type VoiceRecordingResult } from "./chat/voice-recorder-headless.js";
export { useCopilotConversations, type CopilotConversationSummary, type UseCopilotConversationsOptions, type UseCopilotConversationsResult } from "./chat/copilot-conversations-headless.js";
/** @deprecated Import from "@awaken/ui/ai" instead. */
export { AiAssistTrigger, AiPatchPreview, AiUndoStrip, type AiAssistTriggerLabels, type AiAssistTriggerProps, type AiAssistTriggerRequest, type AiPatchPreviewLabels, type AiPatchPreviewProps, type AiUndoStripLabels, type AiUndoStripProps } from "./ai/ai-assist.js";
/** @deprecated Import from "@awaken/ui/ai" instead. */
export { InlineObjectCard, type InlineObjectCardLabels, type InlineObjectCardProps, type InlineObjectCardStatus } from "./ai/inline-object-card.js";
/** @deprecated Import from "@awaken/ui/ai" instead. */
export { AttachmentTray, MessageAttachments, VoiceInputControl, formatAttachmentDuration, formatAttachmentSize, inferAttachmentKind, type AttachmentTrayLabels, type AttachmentTrayProps, type ChatAttachmentItem, type ChatAttachmentKind, type ChatAttachmentStatus, type MessageAttachmentsLabels, type MessageAttachmentsProps, type VoiceInputControlLabels, type VoiceInputControlProps, type VoiceInputMode } from "./chat/attachments.js";
/** @deprecated Import from "@awaken/ui/workbench" instead. */
export { ArtifactCanvasDock, type ArtifactCanvasDockLabels, type ArtifactCanvasDockProps } from "./workbench/artifact-canvas-dock.js";
