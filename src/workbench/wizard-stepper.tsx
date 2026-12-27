import type { ReactNode } from "react";
import { Check } from "../icons/index.js";
import { cx } from "../internal/cx.js";

export type WizardStepState = "done" | "active" | "idle" | "error";

export interface WizardStep {
  readonly id: string;
  readonly order?: number | undefined;
  readonly title: ReactNode;
  readonly description?: ReactNode | undefined;
  readonly state: WizardStepState;
  readonly disabled?: boolean | undefined;
  readonly testId?: string | undefined;
}

export interface WizardStepperProps {
  readonly steps: readonly WizardStep[];
  /** Invoked when a clickable step (typically completed) is activated via click or keyboard. */
  readonly onStepSelect?: ((stepId: string, index: number) => void) | undefined;
  /** Allow jumping back to `"done"` steps when `onStepSelect` is provided. Defaults to `true`. */
  readonly clickableCompleted?: boolean | undefined;
  /** Accessible label for the `<nav>` / stepper landmark. */
  readonly ariaLabel?: string | undefined;
  /** Optional subtle hint rendered beside clickable completed step titles. */
  readonly returnHint?: ReactNode | undefined;
  readonly className?: string | undefined;
  readonly "data-testid"?: string | undefined;
}

/**
 * Product-neutral responsive multi-step wizard stepper (`@awaken/ui/workbench`).
 * Uses native `<button>` elements for interactive completed steps, exposes
 * `aria-current="step"` on the active step, and adapts column count smoothly
 * across desktop and compact viewports using only `--ui-*` tokens.
 */
export function WizardStepper({
  steps,
  onStepSelect,
  clickableCompleted = true,
  ariaLabel = "Progress steps",
  returnHint,
  className,
  "data-testid": testId,
}: WizardStepperProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className={cx("ui-wizard-stepper", className)}
      data-steps={steps.length}
      data-testid={testId}
    >
      <ol className="ui-wizard-stepper__list">
        {steps.map((step, index) => {
          const stepNumber = step.order ?? index + 1;
          const interactive = Boolean(onStepSelect && clickableCompleted && step.state === "done" && !step.disabled);
          const content = (
            <>
              <span className="ui-wizard-stepper__badge" aria-hidden="true">
                {step.state === "done" ? <Check size={13} /> : stepNumber}
              </span>
              <span className="ui-wizard-stepper__copy">
                <span className="ui-wizard-stepper__title">
                  <strong>{step.title}</strong>
                  {interactive && returnHint ? (
                    <span className="ui-wizard-stepper__hint">{returnHint}</span>
                  ) : null}
                </span>
                {step.description !== undefined ? (
                  <span className="ui-wizard-stepper__desc">{step.description}</span>
                ) : null}
              </span>
            </>
          );

          return (
            <li
              key={step.id}
              className="ui-wizard-stepper__item"
              data-state={step.state}
              data-interactive={interactive ? "true" : "false"}
              data-testid={step.testId}
              aria-current={step.state === "active" ? "step" : undefined}
            >
              {interactive ? (
                <button
                  type="button"
                  className="ui-wizard-stepper__btn"
                  onClick={() => onStepSelect?.(step.id, index)}
                >
                  {content}
                </button>
              ) : (
                <div className="ui-wizard-stepper__static">{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
