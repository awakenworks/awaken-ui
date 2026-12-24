import { createContext, useContext, useRef, type ReactNode } from "react";

/**
 * Extension point for higher layers (e.g. `@awaken/ui/ai`, `@awaken/ui/workbench`)
 * to register optional nested label groups via TypeScript module augmentation
 * without introducing L2 -> L3 dependencies.
 */
export interface UiLabelsExtension {}

export interface FormDrawerUiLabels {
  readonly close?: string | undefined;
  readonly submit?: string | undefined;
  readonly cancel?: string | undefined;
  readonly discardPrompt?: string | undefined;
  readonly confirmDiscard?: string | undefined;
  readonly keepEditing?: string | undefined;
}

export interface DataGridUiLabels {
  readonly searchPlaceholder?: string | undefined;
  readonly previous?: ReactNode | undefined;
  readonly next?: ReactNode | undefined;
  readonly columnsButton?: string | undefined;
  readonly selectAllRows?: string | undefined;
  readonly selectRow?: ((rowKey: string) => string) | undefined;
  readonly formatRange?: ((range: {
    readonly from: number;
    readonly to: number;
    readonly total: number;
  }) => ReactNode) | undefined;
}

export interface TaskTrayUiLabels {
  readonly regionLabel?: string | undefined;
  readonly statuses?: Readonly<Partial<Record<"running" | "succeeded" | "failed" | "uncertain", string>>> | undefined;
  readonly reassuranceMessage?: string | undefined;
  readonly retryAction?: string | undefined;
  readonly locateAction?: string | undefined;
  readonly returnToSourceAction?: string | undefined;
  readonly dismissAction?: string | undefined;
}

export interface ToastUiLabels {
  readonly regionLabel?: string | undefined;
  readonly dismiss?: string | undefined;
}

export interface FilterBarUiLabels {
  readonly optionsAriaLabel?: string | undefined;
  readonly searchPlaceholder?: string | undefined;
  readonly searchAriaLabel?: string | undefined;
  readonly reset?: string | undefined;
  readonly formatMatchCount?: ((filtered: number, total: number) => ReactNode) | undefined;
}

export interface BulkActionBarUiLabels {
  readonly regionLabel?: string | undefined;
  readonly clearSelection?: string | undefined;
  readonly formatSelected?: ((count: number) => ReactNode) | undefined;
  readonly formatSelectAll?: ((total: number) => ReactNode) | undefined;
}

export interface StreamConnectionUiLabels {
  readonly statuses?: Readonly<
    Partial<
      Record<
        "idle" | "connecting" | "live" | "reconnecting" | "degraded_polling" | "paused_hidden" | "offline" | "stopped",
        string
      >
    >
  > | undefined;
  readonly reconnectAction?: string | undefined;
  readonly formatAttempt?: ((attempt: number) => string) | undefined;
}

export interface DeadlineMeterUiLabels {
  readonly states?: Readonly<Partial<Record<"unknown" | "ok" | "warning" | "overdue", string>>> | undefined;
  readonly formatRemaining?: ((formattedDuration: string, remainingMs: number) => string) | undefined;
  readonly formatOverdue?: ((formattedDuration: string, overdueMs: number) => string) | undefined;
  readonly progressAriaLabel?: string | undefined;
}

export interface ProblemNoticeUiLabels {
  readonly diagnosticToggle?: string | undefined;
  readonly diagnosticCodeLabel?: string | undefined;
  readonly copyDiagnostic?: string | undefined;
  readonly copiedDiagnostic?: string | undefined;
}

export interface CommandPaletteUiLabels {
  readonly title?: string | undefined;
  readonly placeholder?: string | undefined;
  readonly empty?: string | undefined;
  readonly loading?: string | undefined;
  readonly close?: string | undefined;
  readonly resultsLabel?: string | undefined;
}

export interface AppearanceUiLabels {
  readonly themeLabel?: string | undefined;
  readonly themeLight?: string | undefined;
  readonly themeDark?: string | undefined;
  readonly themeSystem?: string | undefined;
  readonly densityLabel?: string | undefined;
  readonly densityComfortable?: string | undefined;
  readonly densityCompact?: string | undefined;
}

/**
 * Optional global default UI labels shared across `@awaken/ui` primitives.
 * Every component resolves copy in priority order:
 * explicit component prop -> nearest `UiLabelsProvider` -> built-in English default.
 */
export interface UiLabels extends UiLabelsExtension {
  readonly close?: string | undefined;
  readonly cancel?: string | undefined;
  readonly confirm?: string | undefined;
  readonly submit?: string | undefined;
  readonly search?: string | undefined;
  readonly clearSearch?: string | undefined;
  readonly clear?: string | undefined;
  readonly copy?: string | undefined;
  readonly copied?: string | undefined;
  readonly loading?: string | undefined;
  readonly empty?: string | undefined;
  readonly noMatches?: string | undefined;
  readonly details?: string | undefined;
  readonly collapse?: string | undefined;
  readonly expand?: string | undefined;
  readonly retry?: string | undefined;
  readonly previous?: string | undefined;
  readonly next?: string | undefined;
  readonly play?: string | undefined;
  readonly pause?: string | undefined;
  readonly reset?: string | undefined;
  readonly readOnly?: string | undefined;
  readonly selectPlaceholder?: string | undefined;
  readonly formDrawer?: FormDrawerUiLabels | undefined;
  readonly dataGrid?: DataGridUiLabels | undefined;
  readonly taskTray?: TaskTrayUiLabels | undefined;
  readonly toast?: ToastUiLabels | undefined;
  readonly filterBar?: FilterBarUiLabels | undefined;
  readonly bulkActionBar?: BulkActionBarUiLabels | undefined;
  readonly streamConnection?: StreamConnectionUiLabels | undefined;
  readonly deadlineMeter?: DeadlineMeterUiLabels | undefined;
  readonly problemNotice?: ProblemNoticeUiLabels | undefined;
  readonly commandPalette?: CommandPaletteUiLabels | undefined;
  readonly appearance?: AppearanceUiLabels | undefined;
}

export interface UiLabelsProviderProps {
  readonly labels: UiLabels;
  readonly children: ReactNode;
}

/**
 * Identity helper for authoring product `UiLabels` dictionaries with full type
 * checking. When configuring L3 extension label groups, ensure the corresponding
 * L3 subpath is imported in the project so TypeScript merges its
 * `UiLabelsExtension` augmentation.
 */
export function createUiLabels<const T extends UiLabels>(labels: T): T {
  return labels;
}

const EMPTY_UI_LABELS: UiLabels = {};

const UiLabelsContext = createContext<UiLabels>(EMPTY_UI_LABELS);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mergeGroup(
  parentGroup: Record<string, unknown> | undefined,
  overrideGroup: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  if (!overrideGroup) return parentGroup;
  const merged: Record<string, unknown> = { ...(parentGroup ?? {}) };
  for (const [key, value] of Object.entries(overrideGroup)) {
    if (value === undefined) continue;
    const prev = merged[key];
    merged[key] = isPlainRecord(prev) && isPlainRecord(value)
      ? mergeGroup(prev, value)
      : value;
  }
  return merged;
}

function areRecordsEqual(
  a: Record<string, unknown>,
  b: Record<string, unknown>,
  depth = 0,
): boolean {
  if (a === b) return true;
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  for (const key of aKeys) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    const av = a[key];
    const bv = b[key];
    if (Object.is(av, bv)) continue;
    if (depth < 2 && isPlainRecord(av) && isPlainRecord(bv) && areRecordsEqual(av, bv, depth + 1)) {
      continue;
    }
    return false;
  }
  return true;
}

/**
 * Provides default localized labels to descendant `@awaken/ui` components.
 * Nested providers merge partial overrides (including nested label groups)
 * with their nearest ancestor and preserve reference identity when values
 * are structurally unchanged so inline `labels={{ ... }}` props do not trigger
 * unnecessary subtree re-renders.
 */
export function UiLabelsProvider({ labels, children }: UiLabelsProviderProps) {
  const parent = useContext(UiLabelsContext);
  const previousRef = useRef<UiLabels | null>(null);

  const next: Record<string, unknown> = { ...parent };
  for (const [key, value] of Object.entries(labels)) {
    if (value === undefined) continue;
    if (isPlainRecord(value)) {
      const parentVal = (parent as Record<string, unknown>)[key];
      next[key] = mergeGroup(isPlainRecord(parentVal) ? parentVal : undefined, value);
    } else {
      next[key] = value;
    }
  }

  let stable: UiLabels;
  if (
    previousRef.current
    && areRecordsEqual(previousRef.current as Record<string, unknown>, next)
  ) {
    stable = previousRef.current;
  } else {
    stable = next as UiLabels;
    previousRef.current = stable;
  }

  return <UiLabelsContext.Provider value={stable}>{children}</UiLabelsContext.Provider>;
}

/** Returns the active `UiLabels` map from the nearest `UiLabelsProvider`, or `{}`. */
export function useUiLabels(): UiLabels {
  return useContext(UiLabelsContext);
}
