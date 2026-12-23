import type { ReactNode } from "react";
import type { ConfirmCardState } from "../headless/confirm-card.js";
import type { GlassBoxStageState } from "./stage-indicator.js";

export type ConfirmCardUiLabels = {
  readonly states?: Partial<Record<ConfirmCardState, string>> | undefined;
  readonly irreversibleBadge?: string | undefined;
  readonly fieldColumn?: string | undefined;
  readonly beforeColumn?: string | undefined;
  readonly afterColumn?: string | undefined;
  readonly provenanceColumn?: string | undefined;
  readonly editAction?: string | undefined;
  readonly dirtyNotice?: string | undefined;
  readonly staleNotice?: string | undefined;
  readonly unknownNotice?: string | undefined;
  readonly forbiddenNotice?: string | undefined;
  readonly confirmAction?: string | undefined;
  readonly cancelAction?: string | undefined;
  readonly refreshAction?: string | undefined;
  readonly retryOriginalAction?: string | undefined;
  readonly copyHandoffAction?: string | undefined;
  readonly copiedHandoffAction?: string | undefined;
  readonly formatFooter?: ((actor: string, baseline: string) => ReactNode) | undefined;
};

export type GlassBoxPipelineUiLabels = {
  readonly badgePrefix?: string | undefined;
  readonly expand?: string | undefined;
  readonly collapse?: string | undefined;
  readonly enginePrefix?: string | undefined;
  readonly stateLabels?: Partial<Record<GlassBoxStageState, string>> | undefined;
  readonly formatSummary?: ((doneCount: number, totalCount: number) => ReactNode) | undefined;
  readonly formatEngine?: ((engine: ReactNode) => ReactNode) | undefined;
};

export type GlassBoxDependencyUiLabels = {
  readonly prefix?: string | undefined;
  readonly expand?: string | undefined;
  readonly collapse?: string | undefined;
  readonly stateLabels?: Partial<Record<GlassBoxStageState, string>> | undefined;
};

export type GlassBoxProposalUiLabels = {
  readonly expand?: string | undefined;
  readonly collapse?: string | undefined;
  readonly recommendedBadge?: string | undefined;
  readonly impactPrefix?: string | undefined;
  readonly defaultBranchAction?: string | undefined;
  readonly formatImpact?: ((impact: ReactNode) => ReactNode) | undefined;
};

declare module "../core/primitives/ui-labels.js" {
  interface UiLabelsExtension {
    readonly confirmCard?: ConfirmCardUiLabels | undefined;
    readonly glassBoxPipeline?: GlassBoxPipelineUiLabels | undefined;
    readonly glassBoxDependency?: GlassBoxDependencyUiLabels | undefined;
    readonly glassBoxProposal?: GlassBoxProposalUiLabels | undefined;
  }
}
