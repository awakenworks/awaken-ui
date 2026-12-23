import type { StructuredChangeKind } from "../pure/structured-diff.js";

export type ArtifactCanvasUiLabels = {
  readonly dirtyBadge?: string | undefined;
  readonly openFullPage?: string | undefined;
  readonly close?: string | undefined;
};

export type CanvasViewportUiLabels = {
  readonly regionLabel?: string | undefined;
  readonly zoomIn?: string | undefined;
  readonly zoomOut?: string | undefined;
  readonly resetView?: string | undefined;
  readonly fitView?: string | undefined;
};

export type StructuredDiffUiLabels = {
  readonly empty?: string | undefined;
  readonly noMatches?: string | undefined;
  readonly filterPlaceholder?: string | undefined;
  readonly filterAriaLabel?: string | undefined;
  readonly clearFilterLabel?: string | undefined;
  readonly kinds?: Partial<Record<StructuredChangeKind, string>> | undefined;
  readonly provenance?: Partial<Record<"human" | "ai" | "system", string>> | undefined;
  readonly inspectFullValues?: string | undefined;
  readonly copy?: string | undefined;
  readonly copied?: string | undefined;
};

export type EventReplayUiLabels = {
  readonly region?: string | undefined;
  readonly readOnly?: string | undefined;
  readonly play?: string | undefined;
  readonly pause?: string | undefined;
  readonly previous?: string | undefined;
  readonly next?: string | undefined;
  readonly reset?: string | undefined;
  readonly scrubber?: string | undefined;
  readonly stepCounter?: ((current: number, total: number) => string) | undefined;
};

export type ContextReturnBarUiLabels = {
  readonly regionLabel?: string | undefined;
  readonly backAction?: string | undefined;
  readonly clearAction?: string | undefined;
};

declare module "../core/primitives/ui-labels.js" {
  interface UiLabelsExtension {
    readonly artifactCanvas?: ArtifactCanvasUiLabels | undefined;
    readonly canvasViewport?: CanvasViewportUiLabels | undefined;
    readonly structuredDiff?: StructuredDiffUiLabels | undefined;
    readonly eventReplay?: EventReplayUiLabels | undefined;
    readonly contextReturnBar?: ContextReturnBarUiLabels | undefined;
  }
}
