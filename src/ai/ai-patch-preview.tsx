import {
  useId,
  useMemo,
  useState,
  type FormEvent,
  type HTMLAttributes,
} from "react";
import { StatusPill } from "../core/data/badge.js";
import { InlineNotice } from "../core/feedback/inline-notice.js";
import {
  CornerUpRight,
  LoaderCircle,
  RefreshCw,
  Send,
} from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { Button } from "../core/primitives/button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import type {} from "./ui-labels.js";
import {
  computeInlineDiffSegments,
  isPatchBlocked,
  type AiFieldPatch,
  type AiPatchProposal,
} from "../pure/ai-patch.js";
import type { AiPatchSessionStatus } from "../headless/ai-patch.js";

export type AiPatchPreviewLabels = {
  readonly title?: string | undefined;
  readonly streaming?: string | undefined;
  readonly errorTitle?: string | undefined;
  readonly selectAll?: string | undefined;
  readonly clearAll?: string | undefined;
  readonly refinePlaceholder?: string | undefined;
  readonly refineSubmit?: string | undefined;
  readonly formatApplySelected?: ((count: number) => string) | undefined;
  readonly apply?: string | undefined;
  readonly retry?: string | undefined;
  readonly dismiss?: string | undefined;
  readonly cancel?: string | undefined;
  readonly continueInCopilot?: string | undefined;
  readonly addedBadge?: string | undefined;
  readonly changedBadge?: string | undefined;
  readonly blockedBadge?: string | undefined;
};

export type AiPatchPreviewProps<TKey extends string = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "title"
> & {
  readonly status: AiPatchSessionStatus;
  readonly proposal: AiPatchProposal<TKey> | null;
  readonly selectedFields?: readonly TKey[] | undefined;
  readonly onToggleField?: ((field: TKey) => void) | undefined;
  readonly onSelectAll?: (() => void) | undefined;
  readonly onClearAll?: (() => void) | undefined;
  readonly onApply?: (() => void) | undefined;
  readonly onRetry?: (() => void) | undefined;
  readonly onDismiss?: (() => void) | undefined;
  readonly onCancel?: (() => void) | undefined;
  readonly onRefine?: ((instruction: string) => void) | undefined;
  readonly onContinueInCopilot?: (() => void) | undefined;
  readonly error?: string | null | undefined;
  readonly labels?: AiPatchPreviewLabels | undefined;
};

function InlineDiffText({ before, after }: { readonly before: string; readonly after: string }) {
  const segments = useMemo(() => computeInlineDiffSegments(before, after), [before, after]);
  return (
    <div className="ui-ai-patch-diff">
      {segments.map((segment, index) => {
        if (segment.kind === "removed") {
          return (
            <del key={index} className="ui-ai-patch-diff__removed">
              {segment.text}
            </del>
          );
        }
        if (segment.kind === "added") {
          return (
            <ins key={index} className="ui-ai-patch-diff__added">
              {segment.text}
            </ins>
          );
        }
        return (
          <span key={index} className="ui-ai-patch-diff__equal">
            {segment.text}
          </span>
        );
      })}
    </div>
  );
}

/**
 * In-form review card for AI field patches:
 * - Automatically renders a compact inline diff when 1 patch is proposed.
 * - Renders a checkable multi-field changeset with select-all / clear-all when >1 patches exist.
 * - Includes an optional 1-line refine input and Apply / Retry / Dismiss / Continue in Copilot actions.
 */
/**
 * Selectable AI field-patch preview with inline word diffs, guardrail badges,
 * refinement prompt, and undo integration (`useAiPatchSession`).
 *
 * - **When to use**: AI proposing partial edits to an existing form/record that the user can selectively apply.
 * - **Instead use `InlineObjectCard`** when AI proposes creating/editing a standalone structured object inside chat.
 * - **Instead use `StructuredDiff`** (`@awaken/ui/workbench`) for read-only structured object diffing.
 */
export function AiPatchPreview<TKey extends string = string>({
  status,
  proposal,
  selectedFields,
  onToggleField,
  onSelectAll,
  onClearAll,
  onApply,
  onRetry,
  onDismiss,
  onCancel,
  onRefine,
  onContinueInCopilot,
  error,
  labels,
  className,
  ...props
}: AiPatchPreviewProps<TKey>) {
  const uiLabels = useUiLabels();
  const [refineText, setRefineText] = useState("");
  const headingId = useId();

  const patches = proposal?.patches ?? [];
  const selectedSet = useMemo<ReadonlySet<TKey>>(() => {
    if (selectedFields !== undefined) {
      const blocked = new Set(patches.filter(isPatchBlocked).map((patch) => patch.field));
      return new Set(selectedFields.filter((field) => !blocked.has(field)));
    }
    return new Set(patches.filter((patch) => !isPatchBlocked(patch)).map((patch) => patch.field));
  }, [patches, selectedFields]);

  if (status === "idle" || status === "applied") {
    return null;
  }

  const isMulti = patches.length > 1;
  const selectedCount = patches.reduce(
    (count, patch) => (selectedSet.has(patch.field) ? count + 1 : count),
    0,
  );

  const sourceLabel =
    proposal?.sourceLabel ?? labels?.title ?? uiLabels.aiAssist?.title ?? "AI Proposal";
  const streamingLabel =
    labels?.streaming ?? uiLabels.aiAssist?.streaming ?? "Generating suggestions...";
  const errorTitle = labels?.errorTitle ?? uiLabels.aiAssist?.errorTitle ?? "Suggestion failed";
  const selectAllLabel = labels?.selectAll ?? uiLabels.aiAssist?.selectAll ?? "Select all";
  const clearAllLabel = labels?.clearAll ?? uiLabels.aiAssist?.clearAll ?? "Clear all";
  const refinePlaceholder =
    labels?.refinePlaceholder
    ?? uiLabels.aiAssist?.refinePlaceholder
    ?? "Refine this suggestion...";
  const refineSubmitLabel =
    labels?.refineSubmit ?? uiLabels.aiAssist?.refineSubmit ?? "Refine";
  const applyLabel = labels?.apply ?? uiLabels.aiAssist?.apply ?? "Apply";
  const applyButtonLabel = isMulti
    ? labels?.formatApplySelected
      ? labels.formatApplySelected(selectedCount)
      : `${applyLabel} selected (${selectedCount})`
    : applyLabel;
  const retryLabel = labels?.retry ?? uiLabels.aiAssist?.retry ?? uiLabels.retry ?? "Retry";
  const dismissLabel = labels?.dismiss ?? uiLabels.aiAssist?.dismiss ?? "Dismiss";
  const cancelLabel = labels?.cancel ?? uiLabels.cancel ?? "Cancel";
  const continueLabel =
    labels?.continueInCopilot
    ?? uiLabels.aiAssist?.continueInCopilot
    ?? "Continue in Copilot";
  const addedBadge = labels?.addedBadge ?? uiLabels.aiAssist?.addedBadge ?? "Added";
  const changedBadge = labels?.changedBadge ?? uiLabels.aiAssist?.changedBadge ?? "Changed";
  const blockedBadge = labels?.blockedBadge ?? "Blocked";

  const handleRefineSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = refineText.trim();
    if (!trimmed || !onRefine) return;
    setRefineText("");
    onRefine(trimmed);
  };

  return (
    <section
      {...props}
      aria-labelledby={headingId}
      className={cx("ui-ai-patch-preview", className)}
      data-mode={isMulti ? "multi" : "compact"}
      data-status={status}
    >
      <div className="ui-ai-patch-preview__header">
        <div className="ui-ai-patch-preview__title-row">
          <StatusPill tone={status === "error" ? "danger" : "info"}>
            {status === "streaming" ? (
              <span className="ui-ai-patch-preview__streaming-pill">
                <LoaderCircle className="ui-chat-thinking__icon" size={12} />
                {streamingLabel}
              </span>
            ) : (
              sourceLabel
            )}
          </StatusPill>
          <span className="ui-ai-patch-preview__rationale" id={headingId}>
            {status === "error"
              ? errorTitle
              : (proposal?.rationale ?? sourceLabel)}
          </span>
        </div>
        {isMulti && status === "reviewing" && (onSelectAll || onClearAll) ? (
          <div className="ui-ai-patch-preview__selection-controls">
            {onSelectAll ? (
              <Button onClick={onSelectAll} size="sm" variant="ghost">
                {selectAllLabel}
              </Button>
            ) : null}
            {onClearAll ? (
              <Button onClick={onClearAll} size="sm" variant="ghost">
                {clearAllLabel}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {status === "error" ? (
        <InlineNotice tone="danger">
          {error ?? errorTitle}
        </InlineNotice>
      ) : null}

      {patches.length > 0 ? (
        <div className="ui-ai-patch-preview__list">
          {patches.map((patch: AiFieldPatch<TKey>) => {
            const blocked = isPatchBlocked(patch);
            const checked = !blocked && selectedSet.has(patch.field);
            const isAdded = patch.before.length === 0;
            const guardrailTone =
              patch.guardrail?.severity === "blocked"
                ? "danger"
                : patch.guardrail?.severity === "warn"
                  ? "warning"
                  : "success";
            return (
              <div
                key={patch.field}
                className="ui-ai-patch-preview__item"
                data-blocked={blocked ? "true" : undefined}
                data-selected={checked ? "true" : "false"}
              >
                <div className="ui-ai-patch-preview__item-head">
                  {isMulti ? (
                    <label className="ui-ai-patch-preview__checkbox-label">
                      <input
                        checked={checked}
                        disabled={blocked || status === "streaming" || !onToggleField}
                        onChange={() => onToggleField?.(patch.field)}
                        type="checkbox"
                      />
                      <span className="ui-ai-patch-preview__field-label">{patch.label}</span>
                    </label>
                  ) : (
                    <span className="ui-ai-patch-preview__field-label">{patch.label}</span>
                  )}
                  <StatusPill tone={blocked ? "danger" : isAdded ? "success" : "info"}>
                    {blocked ? blockedBadge : isAdded ? addedBadge : changedBadge}
                  </StatusPill>
                </div>
                {patch.guardrail ? (
                  <div
                    className="ui-ai-patch-preview__guardrail"
                    data-severity={patch.guardrail.severity}
                    role={blocked ? "alert" : "status"}
                  >
                    <StatusPill tone={guardrailTone}>
                      {patch.guardrail.code ?? patch.guardrail.severity.toUpperCase()}
                    </StatusPill>
                    <span>{patch.guardrail.message}</span>
                  </div>
                ) : null}
                {patch.reason ? (
                  <p className="ui-ai-patch-preview__reason">{patch.reason}</p>
                ) : null}
                <InlineDiffText
                  after={patch.displayAfter ?? patch.after}
                  before={patch.displayBefore ?? patch.before}
                />
              </div>
            );
          })}
        </div>
      ) : null}

      {status === "reviewing" && onRefine ? (
        <form className="ui-ai-patch-preview__refine" onSubmit={handleRefineSubmit}>
          <input
            aria-label={refinePlaceholder}
            className="ui-input ui-ai-patch-preview__refine-input"
            onChange={(event) => setRefineText(event.target.value)}
            placeholder={refinePlaceholder}
            type="text"
            value={refineText}
          />
          <Button
            disabled={refineText.trim().length === 0}
            icon={<Send size={14} />}
            size="sm"
            type="submit"
            variant="secondary"
          >
            {refineSubmitLabel}
          </Button>
        </form>
      ) : null}

      <div className="ui-ai-patch-preview__footer">
        <div className="ui-ai-patch-preview__footer-start">
          {status === "streaming" && onCancel ? (
            <Button onClick={onCancel} size="sm" variant="secondary">
              {cancelLabel}
            </Button>
          ) : null}
          {status === "reviewing" && onApply ? (
            <Button
              disabled={selectedCount === 0}
              onClick={onApply}
              size="sm"
              variant="primary"
            >
              {applyButtonLabel}
            </Button>
          ) : null}
          {(status === "reviewing" || status === "error") && onRetry ? (
            <Button icon={<RefreshCw size={14} />} onClick={onRetry} size="sm" variant="secondary">
              {retryLabel}
            </Button>
          ) : null}
          {(status === "reviewing" || status === "error") && onDismiss ? (
            <Button onClick={onDismiss} size="sm" variant="ghost">
              {dismissLabel}
            </Button>
          ) : null}
        </div>
        {onContinueInCopilot ? (
          <Button
            icon={<CornerUpRight size={14} />}
            onClick={onContinueInCopilot}
            size="sm"
            variant="ghost"
          >
            {continueLabel}
          </Button>
        ) : null}
      </div>
    </section>
  );
}
