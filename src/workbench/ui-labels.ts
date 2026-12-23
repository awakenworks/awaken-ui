export type ArtifactCanvasUiLabels = {
  readonly dirtyBadge?: string | undefined;
  readonly openFullPage?: string | undefined;
  readonly close?: string | undefined;
};

declare module "../core/primitives/ui-labels.js" {
  interface UiLabelsExtension {
    readonly artifactCanvas?: ArtifactCanvasUiLabels | undefined;
  }
}
