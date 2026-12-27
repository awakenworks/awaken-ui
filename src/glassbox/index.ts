/**
 * Layer 3 — High-Trust & Glass-Box Interaction Patterns (`@awaken/ui/glassbox`).
 * Inline confirmation protocols, truthful status indicators, progressive term help,
 * pipeline/dependency/proposal transparency patterns. Built strictly atop L0–L2.
 */
export type {
  ConfirmCardUiLabels,
  GlassBoxDependencyUiLabels,
  GlassBoxPipelineUiLabels,
  GlassBoxProposalUiLabels,
} from "./ui-labels.js";
export {
  ConfirmCard,
  type ConfirmCardLabels,
  type ConfirmCardProps,
  type ConfirmCardState,
  type ConfirmDiffRow,
} from "./confirm-card.js";
export {
  InlineConfirmButton,
  type InlineConfirmButtonProps,
} from "./inline-confirm-button.js";
export {
  TermHelp,
  type TermHelpLabels,
  type TermHelpProps,
} from "./term-help.js";
export {
  LiveActivityGlyph,
  TruthfulMetric,
  type LiveActivityGlyphLabels,
  type LiveActivityGlyphProps,
  type TruthfulMetricProps,
} from "./truthful-status.js";
export {
  GlassBoxPipelineRail,
  type GlassBoxPipelineRailLabels,
  type GlassBoxPipelineRailProps,
  type GlassBoxPipelineRailTestIds,
  type GlassBoxPipelineStage,
  type GlassBoxStageState,
} from "./pipeline-rail.js";
export {
  GlassBoxProposalCard,
  type GlassBoxDecisionBranch,
  type GlassBoxProposalCardProps,
  type GlassBoxProposalLabels,
  type GlassBoxProposalStatus,
  type GlassBoxProposalTestIds,
  type GlassBoxTone,
} from "./proposal-card.js";
export {
  GlassBoxDependencyChain,
  type GlassBoxDependencyChainLabels,
  type GlassBoxDependencyChainProps,
  type GlassBoxDependencyNode,
} from "./dependency-chain.js";
