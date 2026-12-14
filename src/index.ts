export {
  Button,
  type ButtonProps,
  type ButtonSize,
  type ButtonVariant,
} from "./primitives/button.js";
export { CopyButton, type CopyButtonProps } from "./primitives/copy-button.js";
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
export {
  ChatComposer,
  isComposerSubmitShortcut,
  resizeComposerToContent,
  useAutoGrowingComposer,
  type ChatComposerProps,
  type ChatComposerSendMode,
} from "./chat/composer.js";
export {
  ChatMessageList,
  CHAT_STICK_THRESHOLD,
  isNearChatBottom,
  type ChatMessageListProps,
} from "./chat/message-list.js";
export {
  ChatMessage,
  formatChatTime,
  type ChatMessageProps,
} from "./chat/message.js";
export {
  ToolCallCard,
  ToolCallGroup,
  aggregateToolCallTone,
  type ToolCallCardProps,
  type ToolCallGroupProps,
  type ToolCallLabels,
} from "./chat/tool-call.js";
export {
  ChatThinking,
  ReasoningBlock,
  type ChatThinkingProps,
  type ReasoningBlockProps,
} from "./chat/status.js";
export { ChatApproval, type ChatApprovalProps } from "./chat/approval.js";
export { useChatDraft } from "./chat/draft.js";
export type {
  ChatMessageView,
  ChatRole,
  ToolCallTone,
  ToolCallView,
} from "./chat/model.js";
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

export { SuiteSwitcher, type SuiteSwitcherProduct, type SuiteSwitcherDestination, type SuiteSwitcherProps } from "./navigation/suite-switcher.js";
export { isSensitiveKey, redactSensitive, type RedactionOptions } from "./data/redact-sensitive.js";
export {
  InlineConfirmButton,
  type InlineConfirmButtonProps,
} from "./glassbox/inline-confirm-button.js";
export {
  TermHelp,
  type TermHelpLabels,
  type TermHelpProps,
} from "./glassbox/term-help.js";
export {
  GlassBoxPipelineRail,
  type GlassBoxPipelineRailLabels,
  type GlassBoxPipelineRailProps,
  type GlassBoxPipelineStage,
  type GlassBoxStageState,
} from "./glassbox/pipeline-rail.js";
export {
  GlassBoxProposalCard,
  type GlassBoxDecisionBranch,
  type GlassBoxProposalCardProps,
  type GlassBoxProposalLabels,
  type GlassBoxProposalStatus,
  type GlassBoxTone,
} from "./glassbox/proposal-card.js";
export {
  GlassBoxDependencyChain,
  type GlassBoxDependencyChainLabels,
  type GlassBoxDependencyChainProps,
  type GlassBoxDependencyNode,
} from "./glassbox/dependency-chain.js";
export {
  DelegationStamp,
  type DelegationExecutionState,
  type DelegationStampLabels,
  type DelegationStampProps,
  type DelegationStampStateCopy,
} from "./glassbox/delegation-stamp.js";
export {
  PersonalRuleCard,
  type PersonalRuleCardProps,
  type PersonalRuleMode,
} from "./glassbox/personal-rule-card.js";

export { ConfirmCard, type ConfirmCardLabels, type ConfirmCardProps, type ConfirmCardState, type ConfirmDiffRow } from "./glassbox/confirm-card.js";
export { deriveConfirmCardState, filterEffectiveDiffRows, toneForConfirmState, useConfirmCard, type ConfirmCardTone, type UseConfirmCardOptions, type UseConfirmCardResult } from "./glassbox/confirm-card-headless.js";
export { useFrozenCommand, type FrozenCommandRecord, type FrozenCommandRecovery, type FrozenCommandStatus, type UseFrozenCommandOptions, type UseFrozenCommandResult } from "./hooks/use-frozen-command.js";
export { canOverwriteField, filterProtectedAiPatch, useHumanFieldProtection, type HumanFieldPatchResult, type HumanFieldProtectionEntry } from "./hooks/use-human-field-protection.js";
export { VerifiedCitationBar, type VerifiedCitationBarProps, type VerifiedCitationLabels, type VerifiedCitationLinkProps } from "./chat/verified-citations.js";
export { collectCitationTokens, sanitizeCitationHref, useVerifiedCitations, verifyCitationsInText, type CitationPattern, type VerifiedCitationItem } from "./chat/verified-citations-headless.js";
export { AdaptiveDetailPanel, type AdaptiveDetailPanelProps } from "./overlays/adaptive-detail-panel.js";
export { useAdaptiveDetailPanel, useMediaQuery, type AdaptivePresentation, type UseAdaptiveDetailPanelOptions, type UseAdaptiveDetailPanelResult } from "./overlays/adaptive-detail-panel-headless.js";
export { ChatDraftHandoffBanner, CopilotDock, type ChatDraftHandoffBannerProps, type ChatDraftHandoffLabels, type CopilotDockLabels, type CopilotDockProps } from "./chat/copilot-dock.js";
export { useCopilotDock, useDraftHandoff, type IncomingDraftPrompt, type UseCopilotDockOptions, type UseCopilotDockResult, type UseDraftHandoffOptions, type UseDraftHandoffResult } from "./chat/copilot-dock-headless.js";
export { TaskTray, TaskTrayProvider, useTaskTray, type TaskTrayLabels, type TaskTrayLinkProps, type TaskTrayProps, type TaskTrayProviderProps } from "./feedback/task-tray.js";
export { DEFAULT_TASK_TRAY_TIMINGS, selectVisibleTasks, useTaskTrayController, type StartTaskInput, type TaskTrayApi, type TaskTrayEntry, type TaskTrayStatus, type TaskTrayTimings, type TaskTrayVisibleEntry } from "./feedback/task-tray-headless.js";
export { SearchField, type SearchFieldLabels, type SearchFieldProps } from "./forms/search-field.js";
export { useSearchField, type UseSearchFieldOptions, type UseSearchFieldResult } from "./forms/search-field-headless.js";
export { LiveActivityGlyph, TruthfulMetric, type LiveActivityGlyphLabels, type LiveActivityGlyphProps, type TruthfulMetricProps } from "./glassbox/truthful-status.js";
export { useQueueKeys, type UseQueueKeysOptions } from "./hooks/use-queue-keys.js";
export { clearSessionDraft, DEFAULT_SESSION_DRAFT_TTL_MS, peekSessionDraft, saveSessionDraft, takeSessionDraft, type SessionDraftOptions } from "./hooks/session-drafts.js";
export { EventReplayScrubber, type EventReplayLabels, type EventReplayScrubberProps, type ReplayTimelineStep } from "./data/event-replay.js";
export { useReplayTimeline, type UseReplayTimelineOptions, type UseReplayTimelineResult } from "./data/event-replay-headless.js";
export { StreamConnectionPill, type StreamConnectionLabels, type StreamConnectionPillProps, type StreamConnectionStatus } from "./feedback/stream-connection-pill.js";
export { StructuredDiff, type StructuredDiffLabels, type StructuredDiffProps, type StructuredDiffProvenance } from "./data/structured-diff.js";
export { diffStructuredObjects, type DiffStructuredOptions, type StructuredChange, type StructuredChangeKind } from "./data/structured-diff-headless.js";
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
export { ContextReturnBar, type ContextReturnBarLabels, type ContextReturnBarProps, type ContextReturnLinkProps } from "./navigation/context-return-bar.js";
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
