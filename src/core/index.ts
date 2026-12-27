/**
 * Layer 2 — Business-agnostic, brand-free React UI primitives (`@awaken/ui/core`).
 * Exports strictly neutral primitives, forms, overlays, data display, feedback,
 * layout, surfaces, navigation, and identity components with zero L3 (`ai`,
 * `glassbox`, `workbench`), L4 (`suite`), `brand`, or `testing` dependencies.
 */
export {
  Button,
  type ButtonProps,
  type ButtonSize,
  type ButtonVariant,
} from "./primitives/button.js";
export { CopyButton, type CopyButtonProps } from "./primitives/copy-button.js";
export {
  AwakenUiProvider,
  type AwakenUiProviderProps,
} from "./primitives/awaken-ui-provider.js";
export {
  UiLabelsProvider,
  createUiLabels,
  useUiLabels,
  type AppearanceUiLabels,
  type BulkActionBarUiLabels,
  type CommandPaletteUiLabels,
  type DataGridUiLabels,
  type DeadlineMeterUiLabels,
  type FilterBarUiLabels,
  type FormDrawerUiLabels,
  type ProblemNoticeUiLabels,
  type StreamConnectionUiLabels,
  type TaskTrayUiLabels,
  type ToastUiLabels,
  type UiLabels,
  type UiLabelsExtension,
  type UiLabelsProviderProps,
} from "./primitives/ui-labels.js";

export {
  Dialog,
  type DialogClasses,
  type DialogProps,
  type OverlaySize,
} from "./overlays/dialog.js";
/** @deprecated Use `Dialog`, `Drawer`, or `AlertDialog` instead. Scheduled for removal in 1.0.0. */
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
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  type ContextMenuProps,
  type ContextMenuTriggerProps,
  type DropdownMenuCheckboxItemProps,
  type DropdownMenuContentProps,
  type DropdownMenuItemProps,
  type DropdownMenuProps,
  type DropdownMenuRadioGroupProps,
  type DropdownMenuRadioItemProps,
  type DropdownMenuSubProps,
  type DropdownMenuSubTriggerProps,
  type DropdownMenuTriggerProps,
  type MenuAlign,
  type MenuSide,
} from "./overlays/menu.js";
export { AppearanceMenuGroup, useUiAppearance, type AppearanceMenuGroupProps, type AppearanceMenuLabels, type UiDensityPreference, type UiThemeAttrMap, type UiThemePreference, type UseUiAppearanceOptions, type UseUiAppearanceResult } from "./overlays/appearance-menu.js";
export {
  CommandPalette,
  defaultFilterCommandPaletteItems,
  type CommandPaletteItem,
  type CommandPaletteLabels,
  type CommandPaletteProps,
  type CommandPaletteTestIds,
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
  FormDrawer,
  useDirtyOverlayGuard,
  type FormDrawerLabels,
  type FormDrawerProps,
  type UseDirtyOverlayGuardOptions,
  type UseDirtyOverlayGuardResult,
} from "./overlays/form-drawer.js";

export {
  Field,
  CheckboxField,
  SelectField,
  TextAreaField,
  TextField,
  type FieldContext,
  type FieldControlSize,
  type FieldProps,
} from "./forms/field.js";
/** @deprecated Use `Field` and `SelectField` directly. Scheduled for removal in 1.0.0. */
export {
  Field as FieldShell,
  SelectField as SelectFieldShell,
} from "./forms/field.js";
export {
  CheckPicker,
  type CheckPickerClasses,
  type CheckPickerOption,
  type CheckPickerProps,
} from "./forms/check-picker.js";
export {
  Combobox,
  defaultFilterComboboxOption,
  type ComboboxLabels,
  type ComboboxOption,
  type ComboboxProps,
} from "./forms/combobox.js";
export {
  MultiCombobox,
  type MultiComboboxLabels,
  type MultiComboboxProps,
} from "./forms/multi-combobox.js";
export {
  DatePicker,
  DateRangePicker,
  type DatePickerLabels,
  type DatePickerProps,
  type DateRangePickerProps,
  type DateRangeValue,
} from "./forms/date-picker.js";
/** @deprecated Use `FormDrawer` or `Dialog` + native `<form>` instead. Scheduled for removal in 1.0.0. */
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
  type SegmentedControlRole,
  type SegmentedControlSize,
} from "./forms/segmented-control.js";
export {
  SearchField,
  type SearchFieldLabels,
  type SearchFieldProps,
} from "./forms/search-field.js";
export {
  useSearchField,
  type UseSearchFieldOptions,
  type UseSearchFieldResult,
} from "../headless/search-field.js";

export {
  Badge,
  Chip,
  StatusPill,
  type BadgeProps,
  type ChipProps,
  type CoreUiTone,
  type LegacyUiTone,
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
  type DataTableProps,
} from "./data/table.js";
export {
  DataGrid,
  type DataGridClasses,
  type DataGridColumn,
  type DataGridColumnAlign,
  type DataGridColumnSticky,
  type DataGridLabels,
  type DataGridProps,
  type DataGridRowProps,
  type DataGridState,
  type DataGridVirtualizeOptions,
} from "./data/grid.js";
export {
  FilterBar,
  type FilterBarLabels,
  type FilterBarOption,
  type FilterBarProps,
} from "./data/filter-bar.js";
export {
  BulkActionBar,
  type BulkActionBarLabels,
  type BulkActionBarProps,
} from "./data/bulk-action-bar.js";
export {
  TreeView,
  type TreeViewNode,
  type TreeViewProps,
} from "./data/tree-view.js";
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
export { StatusDot, type StatusDotProps } from "./data/status-dot.js";
export {
  StatCard,
  StatGrid,
  type StatCardProps,
  type StatTone,
} from "./data/stat-card.js";
export {
  isSensitiveKey,
  redactSensitive,
  type RedactionOptions,
} from "../pure/redact-sensitive.js";

export { ToastProvider, useToast, type ToastApi, type ToastAction, type ToastPlacement, type ToastProviderProps, type ToastRequest, type ToastTone } from "./feedback/toast.js";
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
export { ErrorBoundary, type ErrorBoundaryFallbackProps, type ErrorBoundaryProps, type ErrorBoundaryVariant } from "./feedback/error-boundary.js";
export {
  TaskTray,
  TaskTrayProvider,
  useTaskTray,
  type TaskTrayLabels,
  type TaskTrayLinkProps,
  type TaskTrayProps,
  type TaskTrayProviderProps,
} from "./feedback/task-tray.js";
export {
  DEFAULT_TASK_TRAY_TIMINGS,
  selectVisibleTasks,
  useTaskTrayController,
  type StartTaskInput,
  type TaskTrayApi,
  type TaskTrayEntry,
  type TaskTrayStatus,
  type TaskTrayTimings,
  type TaskTrayVisibleEntry,
} from "../headless/task-tray.js";
export {
  StreamConnectionPill,
  type StreamConnectionLabels,
  type StreamConnectionPillProps,
  type StreamConnectionStatus,
} from "./feedback/stream-connection-pill.js";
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
  Cluster,
  SplitPane,
  Stack,
  ToolbarRow,
  type ClusterProps,
  type LayoutAlign,
  type LayoutGap,
  type LayoutJustify,
  type StackProps,
} from "./layout/layout.js";
export {
  StickyActionBar,
  type StickyActionBarPlacement,
  type StickyActionBarProps,
} from "./layout/sticky-action-bar.js";
export {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
  type AccordionItemProps,
  type AccordionPanelProps,
  type AccordionProps,
  type AccordionTriggerProps,
} from "./layout/accordion.js";
export {
  ResizableSplitPane,
  type ResizableSplitPaneProps,
} from "./layout/resizable-split-pane.js";
export {
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  type CardHeaderHeadingTag,
  type CardHeaderProps,
  type CardProps,
  type CardSectionProps,
} from "./surfaces/card.js";
/** @deprecated Use `Card` or `AdaptiveDetailPanel` instead. Scheduled for removal in 1.0.0. */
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
/** @deprecated Use `ToolbarRow` + `Cluster` instead. Scheduled for removal in 1.0.0. */
export {
  Toolbar,
  ToolbarLead,
  ToolbarSpacer,
} from "./surfaces/toolbar.js";

export { Tabs, TabList, Tab, TabPanel, type TabsProps, type TabsActivationMode, type TabsOrientation, type TabsVariant, type TabProps, type TabPanelProps } from "./navigation/tabs.js";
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
  useUnsavedChangesGuard,
  type GuardedAction,
} from "../headless/use-unsaved-changes-guard.js";
export {
  useCommandPalette,
  useCommandPaletteShortcut,
  type CommandPaletteState,
  type UseCommandPaletteOptions,
  type UseCommandPaletteShortcutOptions,
} from "../headless/use-command-palette.js";
export {
  useQueueKeys,
  type UseQueueKeysOptions,
} from "../headless/use-queue-keys.js";
export {
  clearSessionDraft,
  DEFAULT_SESSION_DRAFT_TTL_MS,
  peekSessionDraft,
  saveSessionDraft,
  takeSessionDraft,
  type SessionDraftOptions,
} from "../pure/session-drafts.js";
