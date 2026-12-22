/**
 * Layer 3 — Multi-Pane Workbench & Authoring Patterns (`@awaken/ui/workbench`).
 * Product-neutral composite layouts for complex console authoring, context rails,
 * lossless drill-down returns, keep-alive local tabs, event replay, and structured diffing.
 */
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
} from "../surfaces/authoring.js";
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
} from "../surfaces/context-panel.js";
export {
  ContextReturnBar,
  type ContextReturnBarLabels,
  type ContextReturnBarProps,
  type ContextReturnLinkProps,
} from "../navigation/context-return-bar.js";
export {
  KeepAliveTabs,
  type KeepAliveTabItem,
  type KeepAliveTabsProps,
} from "../navigation/keep-alive-tabs.js";
export {
  AdaptiveDetailPanel,
  type AdaptiveDetailPanelProps,
} from "../overlays/adaptive-detail-panel.js";
export {
  EventReplayScrubber,
  type EventReplayLabels,
  type EventReplayScrubberProps,
  type ReplayTimelineStep,
} from "../data/event-replay.js";
export {
  StructuredDiff,
  type StructuredDiffLabels,
  type StructuredDiffProps,
  type StructuredDiffProvenance,
} from "../data/structured-diff.js";
export {
  ArtifactCanvasDock,
  type ArtifactCanvasDockLabels,
  type ArtifactCanvasDockProps,
} from "./artifact-canvas-dock.js";
