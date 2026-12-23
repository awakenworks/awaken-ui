import { createContext, useContext, useMemo, type ReactNode } from "react";

/**
 * Extension point for higher layers (e.g. `@awaken/ui/ai`, `@awaken/ui/workbench`)
 * to register optional nested label groups via TypeScript module augmentation
 * without introducing L2 -> L3 dependencies.
 */
export interface UiLabelsExtension {}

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
}

export interface UiLabelsProviderProps {
  readonly labels: UiLabels;
  readonly children: ReactNode;
}

const EMPTY_UI_LABELS: UiLabels = {};

const UiLabelsContext = createContext<UiLabels>(EMPTY_UI_LABELS);

function mergeGroup<T extends Record<string, string | undefined>>(
  parentGroup: T | undefined,
  overrideGroup: T | undefined,
): T | undefined {
  if (!overrideGroup) return parentGroup;
  const defined: Record<string, string> = {};
  for (const [key, value] of Object.entries(overrideGroup)) {
    if (value !== undefined) {
      defined[key] = value;
    }
  }
  return { ...(parentGroup ?? {}), ...defined } as T;
}

/**
 * Provides default localized labels to descendant `@awaken/ui` components.
 * Nested providers merge partial overrides (including nested label groups)
 * with their nearest ancestor.
 */
export function UiLabelsProvider({ labels, children }: UiLabelsProviderProps) {
  const parent = useContext(UiLabelsContext);
  const merged = useMemo<UiLabels>(() => {
    const next: Record<string, unknown> = { ...parent };
    for (const [key, value] of Object.entries(labels)) {
      if (value === undefined) continue;
      if (typeof value === "object" && value !== null) {
        next[key] = mergeGroup(
          (parent as Record<string, Record<string, string | undefined> | undefined>)[key],
          value as Record<string, string | undefined>,
        );
      } else {
        next[key] = value;
      }
    }
    return next as UiLabels;
  }, [parent, labels]);

  return <UiLabelsContext.Provider value={merged}>{children}</UiLabelsContext.Provider>;
}

/** Returns the active `UiLabels` map from the nearest `UiLabelsProvider`, or `{}`. */
export function useUiLabels(): UiLabels {
  return useContext(UiLabelsContext);
}
