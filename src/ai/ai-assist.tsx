import {
  useState,
  type FormEvent,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import {
  CheckCircle2,
  ChevronDown,
  RotateCcw,
  Send,
  Sparkles,
  WandSparkles,
  X,
} from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { Popover, type PopoverPlacement } from "../core/overlays/popover.js";
import { Button, type ButtonSize, type ButtonVariant } from "../core/primitives/button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import type {} from "./ui-labels.js";
import type { AiAssistPreset } from "../pure/ai-patch.js";

export {
  AiPatchPreview,
  type AiPatchPreviewLabels,
  type AiPatchPreviewProps,
} from "./ai-patch-preview.js";

export type AiAssistTriggerRequest = {
  readonly presetId?: string;
  readonly instruction?: string;
};

export type AiAssistTriggerLabels = {
  readonly generate?: string | undefined;
  readonly optimize?: string | undefined;
  readonly generating?: string | undefined;
  readonly presetsAriaLabel?: string | undefined;
  readonly customInstructionPlaceholder?: string | undefined;
  readonly customInstructionSubmit?: string | undefined;
};

export type AiAssistTriggerProps = {
  readonly hasContent?: boolean | undefined;
  readonly presets?: readonly AiAssistPreset[] | undefined;
  readonly onTrigger: (request: AiAssistTriggerRequest) => void;
  readonly loading?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  readonly allowCustomInstruction?: boolean | undefined;
  readonly size?: ButtonSize | undefined;
  readonly variant?: ButtonVariant | undefined;
  readonly placement?: PopoverPlacement | undefined;
  readonly labels?: AiAssistTriggerLabels | undefined;
  readonly className?: string | undefined;
};

/**
 * In-form AI assist entry point:
 * - Empty field state: single-click `Generate` button.
 * - Populated state with presets or custom instruction: dropdown `Optimize` popover
 *   with preset actions and an optional 1-line custom instruction input.
 */
export function AiAssistTrigger({
  hasContent = false,
  presets,
  onTrigger,
  loading = false,
  disabled = false,
  allowCustomInstruction = false,
  size = "sm",
  variant = "secondary",
  placement = "bottom-end",
  labels,
  className,
}: AiAssistTriggerProps) {
  const uiLabels = useUiLabels();
  const [open, setOpen] = useState(false);
  const [instruction, setInstruction] = useState("");

  const generateLabel = labels?.generate ?? uiLabels.aiAssist?.generate ?? "Generate";
  const optimizeLabel = labels?.optimize ?? uiLabels.aiAssist?.optimize ?? "Optimize";
  const generatingLabel = labels?.generating ?? uiLabels.aiAssist?.generating ?? "Generating...";
  const presetsAriaLabel = labels?.presetsAriaLabel ?? optimizeLabel;
  const customPlaceholder =
    labels?.customInstructionPlaceholder
    ?? uiLabels.aiAssist?.customInstructionPlaceholder
    ?? "Custom instruction...";
  const customSubmitLabel =
    labels?.customInstructionSubmit
    ?? uiLabels.aiAssist?.customInstructionSubmit
    ?? "Run";

  const hasPopoverMenu =
    hasContent && ((presets && presets.length > 0) || allowCustomInstruction);

  if (!hasPopoverMenu) {
    return (
      <Button
        className={cx("ui-ai-assist-trigger", className)}
        disabled={disabled}
        icon={hasContent ? <WandSparkles size={14} /> : <Sparkles size={14} />}
        loading={loading}
        loadingLabel={generatingLabel}
        onClick={() => onTrigger({})}
        size={size}
        variant={variant}
      >
        {hasContent ? optimizeLabel : generateLabel}
      </Button>
    );
  }

  const handleCustomSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = instruction.trim();
    if (!trimmed) return;
    setInstruction("");
    setOpen(false);
    onTrigger({ instruction: trimmed });
  };

  return (
    <Popover
      aria-label={presetsAriaLabel}
      className={cx("ui-ai-assist-trigger-popover", className)}
      contentClassName="ui-ai-assist-menu"
      onOpenChange={setOpen}
      open={open}
      placement={placement}
      role="dialog"
      content={
        <div className="ui-ai-assist-menu__body">
          {presets && presets.length > 0 ? (
            <div className="ui-ai-assist-menu__presets">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  className="ui-ai-assist-menu__preset"
                  disabled={disabled || loading || preset.disabled}
                  onClick={() => {
                    setOpen(false);
                    onTrigger({
                      presetId: preset.id,
                      ...(preset.instruction !== undefined
                        ? { instruction: preset.instruction }
                        : {}),
                    });
                  }}
                  type="button"
                >
                  <span className="ui-ai-assist-menu__preset-label">{preset.label}</span>
                  {preset.description ? (
                    <span className="ui-ai-assist-menu__preset-desc">{preset.description}</span>
                  ) : null}
                </button>
              ))}
            </div>
          ) : null}
          {allowCustomInstruction ? (
            <form className="ui-ai-assist-menu__custom" onSubmit={handleCustomSubmit}>
              <input
                aria-label={customPlaceholder}
                className="ui-input ui-ai-assist-menu__input"
                disabled={disabled || loading}
                onChange={(event) => setInstruction(event.target.value)}
                placeholder={customPlaceholder}
                type="text"
                value={instruction}
              />
              <Button
                aria-label={customSubmitLabel}
                disabled={disabled || loading || instruction.trim().length === 0}
                icon={<Send size={14} />}
                size="sm"
                type="submit"
                variant="primary"
              >
                {customSubmitLabel}
              </Button>
            </form>
          ) : null}
        </div>
      }
    >
      <Button
        className="ui-ai-assist-trigger"
        disabled={disabled}
        icon={<WandSparkles size={14} />}
        loading={loading}
        loadingLabel={generatingLabel}
        size={size}
        variant={variant}
      >
        <span>{optimizeLabel}</span>
        <ChevronDown size={14} />
      </Button>
    </Popover>
  );
}

export type AiUndoStripLabels = {
  readonly formatApplied?: ((count: number) => string) | undefined;
  readonly undo?: string | undefined;
  readonly dismiss?: string | undefined;
};

export type AiUndoStripProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  readonly appliedCount: number;
  readonly message?: ReactNode | undefined;
  readonly onUndo: () => void;
  readonly onDismiss?: (() => void) | undefined;
  readonly labels?: AiUndoStripLabels | undefined;
};

/**
 * Compact 1-line post-apply receipt offering immediate one-click undo.
 */
export function AiUndoStrip({
  appliedCount,
  message,
  onUndo,
  onDismiss,
  labels,
  className,
  ...props
}: AiUndoStripProps) {
  const uiLabels = useUiLabels();

  if (appliedCount <= 0 && message === undefined) {
    return null;
  }

  const undoLabel = labels?.undo ?? uiLabels.aiAssist?.undo ?? "Undo";
  const dismissLabel = labels?.dismiss ?? uiLabels.aiAssist?.dismiss ?? uiLabels.close ?? "Dismiss";
  const resolvedMessage =
    message
    ?? (labels?.formatApplied
      ? labels.formatApplied(appliedCount)
      : appliedCount === 1
        ? "Applied 1 AI suggestion"
        : `Applied ${appliedCount} AI suggestions`);

  return (
    <div
      {...props}
      className={cx("ui-ai-undo-strip", className)}
      role="status"
    >
      <div className="ui-ai-undo-strip__copy">
        <CheckCircle2 className="ui-ai-undo-strip__icon" size={14} />
        <span>{resolvedMessage}</span>
      </div>
      <div className="ui-ai-undo-strip__actions">
        <Button icon={<RotateCcw size={14} />} onClick={onUndo} size="sm" variant="ghost">
          {undoLabel}
        </Button>
        {onDismiss ? (
          <Button
            aria-label={dismissLabel}
            icon={<X size={14} />}
            onClick={onDismiss}
            size="sm"
            variant="icon"
          />
        ) : null}
      </div>
    </div>
  );
}
