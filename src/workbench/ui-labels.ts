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

declare module "../core/primitives/ui-labels.js" {
  interface UiLabelsExtension {
    readonly artifactCanvas?: ArtifactCanvasUiLabels | undefined;
    readonly canvasViewport?: CanvasViewportUiLabels | undefined;
  }
}
