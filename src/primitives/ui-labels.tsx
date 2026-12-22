import { createContext, useContext, useMemo, type ReactNode } from "react";

export type AiAssistUiLabels = {
  readonly generate?: string | undefined;
  readonly optimize?: string | undefined;
  readonly generating?: string | undefined;
  readonly title?: string | undefined;
  readonly streaming?: string | undefined;
  readonly errorTitle?: string | undefined;
  readonly selectAll?: string | undefined;
  readonly clearAll?: string | undefined;
  readonly refinePlaceholder?: string | undefined;
  readonly refineSubmit?: string | undefined;
  readonly customInstructionPlaceholder?: string | undefined;
  readonly customInstructionSubmit?: string | undefined;
  readonly apply?: string | undefined;
  readonly retry?: string | undefined;
  readonly dismiss?: string | undefined;
  readonly undo?: string | undefined;
  readonly continueInCopilot?: string | undefined;
  readonly addedBadge?: string | undefined;
  readonly changedBadge?: string | undefined;
};

export type InlineObjectUiLabels = {
  readonly submit?: string | undefined;
  readonly submitting?: string | undefined;
  readonly dismiss?: string | undefined;
  readonly retry?: string | undefined;
  readonly open?: string | undefined;
  readonly statusStreaming?: string | undefined;
  readonly statusEditing?: string | undefined;
  readonly statusSubmitting?: string | undefined;
  readonly statusCommitted?: string | undefined;
  readonly statusError?: string | undefined;
  readonly statusDismissed?: string | undefined;
};

export type ArtifactCanvasUiLabels = {
  readonly dirtyBadge?: string | undefined;
  readonly openFullPage?: string | undefined;
  readonly close?: string | undefined;
};

export type CopilotDockUiLabels = {
  readonly closeLabel?: string | undefined;
  readonly dismissContextSwitchLabel?: string | undefined;
  readonly enterFocusModeLabel?: string | undefined;
  readonly exitFocusModeLabel?: string | undefined;
};

export type AttachmentsUiLabels = {
  readonly attachFiles?: string | undefined;
  readonly dropFiles?: string | undefined;
  readonly removeAttachment?: string | undefined;
  readonly retryAttachment?: string | undefined;
  readonly uploading?: string | undefined;
  readonly queued?: string | undefined;
  readonly uploadError?: string | undefined;
  readonly startRecording?: string | undefined;
  readonly stopRecording?: string | undefined;
  readonly cancelRecording?: string | undefined;
  readonly recording?: string | undefined;
  readonly voiceUnsupported?: string | undefined;
  readonly openImage?: string | undefined;
  readonly downloadFile?: string | undefined;
  readonly audioLabel?: string | undefined;
};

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
  readonly aiAssist?: AiAssistUiLabels | undefined;
  readonly inlineObject?: InlineObjectUiLabels | undefined;
  readonly artifactCanvas?: ArtifactCanvasUiLabels | undefined;
  readonly copilotDock?: CopilotDockUiLabels | undefined;
  readonly attachments?: AttachmentsUiLabels | undefined;
};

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
          parent[key as keyof UiLabels] as Record<string, string | undefined> | undefined,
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
