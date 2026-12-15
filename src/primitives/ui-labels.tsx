import { createContext, useContext, useMemo, type ReactNode } from "react";

/**
 * Optional global default UI labels shared across `@awaken/ui` primitives.
 * Every component resolves copy in priority order:
 * explicit component prop -> nearest `UiLabelsProvider` -> built-in English default.
 */
export type UiLabels = {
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
};

export interface UiLabelsProviderProps {
  readonly labels: UiLabels;
  readonly children: ReactNode;
}

const EMPTY_UI_LABELS: UiLabels = {};

const UiLabelsContext = createContext<UiLabels>(EMPTY_UI_LABELS);

/**
 * Provides default localized labels to descendant `@awaken/ui` components.
 * Nested providers merge partial overrides with their nearest ancestor.
 */
export function UiLabelsProvider({ labels, children }: UiLabelsProviderProps) {
  const parent = useContext(UiLabelsContext);
  const merged = useMemo<UiLabels>(() => {
    const definedOverrides: Record<string, string> = {};
    for (const [key, value] of Object.entries(labels)) {
      if (value !== undefined) {
        definedOverrides[key] = value;
      }
    }
    return { ...parent, ...definedOverrides };
  }, [parent, labels]);

  return <UiLabelsContext.Provider value={merged}>{children}</UiLabelsContext.Provider>;
}

/** Returns the active `UiLabels` map from the nearest `UiLabelsProvider`, or `{}`. */
export function useUiLabels(): UiLabels {
  return useContext(UiLabelsContext);
}
