/**
 * Layer 3 — Multi-Pane Workbench & Authoring Patterns (`@awaken/ui/workbench`).
 * Product-neutral composite layouts for complex console authoring, context rails,
 * lossless drill-down returns, keep-alive local tabs, event replay, and structured diffing.
 */
export type {
  ArtifactCanvasUiLabels,
  CanvasViewportUiLabels,
  ContextReturnBarUiLabels,
  EventReplayUiLabels,
  StructuredDiffUiLabels,
} from "./ui-labels.js";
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
} from "./authoring.js";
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
} from "./context-panel.js";
export {
  ContextReturnBar,
  type ContextReturnBarLabels,
  type ContextReturnBarProps,
  type ContextReturnLinkProps,
} from "./context-return-bar.js";
export {
  KeepAliveTabs,
  type KeepAliveTabItem,
  type KeepAliveTabsProps,
} from "./keep-alive-tabs.js";
export {
  AdaptiveDetailPanel,
  type AdaptiveDetailPanelProps,
} from "./adaptive-detail-panel.js";
export {
  EventReplayScrubber,
  type EventReplayLabels,
  type EventReplayScrubberProps,
  type ReplayTimelineStep,
} from "./event-replay.js";
export {
  StructuredDiff,
  type StructuredDiffLabels,
  type StructuredDiffProps,
  type StructuredDiffProvenance,
} from "./structured-diff.js";
export {
  ArtifactCanvasDock,
  type ArtifactCanvasDockLabels,
  type ArtifactCanvasDockLinkProps,
  type ArtifactCanvasDockProps,
} from "./artifact-canvas-dock.js";
export {
  CanvasViewport,
  type CanvasBounds,
  type CanvasTransform,
  type CanvasViewportLabels,
  type CanvasViewportProps,
} from "./canvas-viewport.js";
export {
  CanvasSelectionBox,
  type CanvasSelectionBoxProps,
} from "./canvas-selection-box.js";
export {
  WizardStepper,
  type WizardStep,
  type WizardStepState,
  type WizardStepperProps,
} from "./wizard-stepper.js";
