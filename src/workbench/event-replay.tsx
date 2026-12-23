import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, CirclePause, Play, RotateCcw } from "../icons/index.js";
import { Button } from "../core/primitives/button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import type {} from "./ui-labels.js";
import { Badge } from "../core/data/badge.js";
import { useReplayTimeline } from "../headless/event-replay.js";

export interface ReplayTimelineStep {
  readonly id: string;
  readonly label: string;
  readonly group?: string | undefined;
  readonly timestamp?: string | undefined;
  readonly detail?: ReactNode | undefined;
}

export interface EventReplayLabels {
  readonly region?: string | undefined;
  readonly readOnly?: string | undefined;
  readonly play?: string | undefined;
  readonly pause?: string | undefined;
  readonly previous?: string | undefined;
  readonly next?: string | undefined;
  readonly reset?: string | undefined;
  readonly scrubber?: string | undefined;
  readonly stepCounter?: ((current: number, total: number) => string) | undefined;
}

export interface EventReplayScrubberProps<Step extends ReplayTimelineStep = ReplayTimelineStep> {
  readonly steps: readonly Step[];
  readonly initialIndex?: number | undefined;
  readonly intervalMs?: number | undefined;
  readonly labels?: EventReplayLabels | undefined;
  readonly renderStep?: ((step: Step, index: number) => ReactNode) | undefined;
  readonly className?: string | undefined;
}

/**
 * Product-neutral read-only execution / audit timeline replay scrubber.
 * Allows operators to step backward/forward, scrub via range slider, or play
 * through recorded steps without mutating underlying state.
 */
export function EventReplayScrubber<Step extends ReplayTimelineStep = ReplayTimelineStep>({
  steps,
  initialIndex,
  intervalMs = 900,
  labels,
  renderStep,
  className,
}: EventReplayScrubberProps<Step>) {
  const uiLabels = useUiLabels();
  const replay = useReplayTimeline({
    count: steps.length,
    initialIndex,
    intervalMs,
  });

  const erLabels = uiLabels.eventReplay;
  if (steps.length === 0) return null;
  const activeStep = steps[replay.index]!;
  const stepCounter = labels?.stepCounter ?? erLabels?.stepCounter;
  const counterText = stepCounter
    ? stepCounter(replay.index + 1, steps.length)
    : `${replay.index + 1} / ${steps.length}`;

  return (
    <section
      className={className ? `ui-event-replay ${className}` : "ui-event-replay"}
      aria-label={labels?.region ?? erLabels?.region ?? "Execution replay"}
    >
      <div className="ui-event-replay__bar">
        <div className="ui-event-replay__controls">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label={labels?.previous ?? erLabels?.previous ?? uiLabels.previous ?? "Previous step"}
            disabled={!replay.canStepBack}
            icon={<ArrowLeft aria-hidden="true" />}
            onClick={replay.stepBack}
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            aria-label={
              replay.playing
                ? (labels?.pause ?? erLabels?.pause ?? uiLabels.pause ?? "Pause replay")
                : (labels?.play ?? erLabels?.play ?? uiLabels.play ?? "Play replay")
            }
            disabled={steps.length <= 1}
            icon={replay.playing ? <CirclePause aria-hidden="true" /> : <Play aria-hidden="true" />}
            onClick={replay.togglePlay}
          >
            {replay.playing
              ? (labels?.pause ?? erLabels?.pause ?? uiLabels.pause ?? "Pause")
              : (labels?.play ?? erLabels?.play ?? uiLabels.play ?? "Replay")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label={labels?.next ?? erLabels?.next ?? uiLabels.next ?? "Next step"}
            disabled={!replay.canStepForward}
            icon={<ArrowRight aria-hidden="true" />}
            onClick={replay.stepForward}
          />
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label={labels?.reset ?? erLabels?.reset ?? uiLabels.reset ?? "Restart replay"}
            disabled={replay.index === 0 && !replay.playing}
            icon={<RotateCcw aria-hidden="true" />}
            onClick={replay.reset}
          />
        </div>
        <input
          type="range"
          className="ui-event-replay__slider"
          aria-label={labels?.scrubber ?? erLabels?.scrubber ?? "Timeline step"}
          min={0}
          max={Math.max(0, steps.length - 1)}
          value={replay.index}
          disabled={steps.length <= 1}
          onChange={(event) => {
            replay.pause();
            replay.seek(Number(event.currentTarget.value));
          }}
        />
        <div className="ui-event-replay__meta">
          <span className="ui-event-replay__counter">{counterText}</span>
          <Badge tone="neutral">{labels?.readOnly ?? erLabels?.readOnly ?? uiLabels.readOnly ?? "Read-only"}</Badge>
        </div>
      </div>

      <div className="ui-event-replay__stage" aria-live="polite">
        {renderStep ? (
          renderStep(activeStep, replay.index)
        ) : (
          <div className="ui-event-replay__default-step">
            <div className="ui-event-replay__step-head">
              {activeStep.group ? <Badge tone="info">{activeStep.group}</Badge> : null}
              <strong>{activeStep.label}</strong>
              {activeStep.timestamp ? <span className="ui-event-replay__time">{activeStep.timestamp}</span> : null}
            </div>
            {activeStep.detail ? <div className="ui-event-replay__detail">{activeStep.detail}</div> : null}
          </div>
        )}
      </div>
    </section>
  );
}
