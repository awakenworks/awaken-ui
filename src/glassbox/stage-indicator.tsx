import {
  Check,
  Circle,
  LoaderCircle,
  OctagonX,
  TriangleAlert,
} from "../icons/index.js";
import type { UiTone } from "../core/data/badge.js";

export type GlassBoxStageState = "pending" | "running" | "done" | "warn" | "blocked";
export type GlassBoxTone = Extract<UiTone, "neutral" | "info" | "success" | "warning" | "danger">;

export function toneForStageState(state: GlassBoxStageState): GlassBoxTone {
  switch (state) {
    case "done":
      return "success";
    case "running":
      return "info";
    case "warn":
      return "warning";
    case "blocked":
      return "danger";
    case "pending":
      return "neutral";
  }
}

export function StageStateIcon({ state }: { readonly state: GlassBoxStageState }) {
  switch (state) {
    case "done":
      return <Check aria-hidden="true" className="ui-gb-state-icon" data-state={state} size={12} />;
    case "running":
      return (
        <LoaderCircle
          aria-hidden="true"
          className="ui-gb-state-icon ui-gb-state-icon--spin"
          data-state={state}
          size={12}
        />
      );
    case "warn":
      return <TriangleAlert aria-hidden="true" className="ui-gb-state-icon" data-state={state} size={12} />;
    case "blocked":
      return <OctagonX aria-hidden="true" className="ui-gb-state-icon" data-state={state} size={12} />;
    case "pending":
      return <Circle aria-hidden="true" className="ui-gb-state-icon" data-state={state} size={12} />;
  }
}
