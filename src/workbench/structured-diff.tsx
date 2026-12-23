import { useMemo, useState, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../internal/cx.js";
import { Badge, type BadgeProps } from "../core/data/badge.js";
import { JsonInspector } from "../core/data/json-inspector.js";
import {
  diffStructuredObjects,
  type DiffStructuredOptions,
  type StructuredChange,
  type StructuredChangeKind,
} from "../pure/structured-diff.js";
import { SearchField } from "../core/forms/search-field.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import type {} from "./ui-labels.js";

export type StructuredDiffProvenance = "human" | "ai" | "system";

export interface StructuredDiffLabels {
  readonly empty?: string | undefined;
  readonly noMatches?: string | undefined;
  readonly filterPlaceholder?: string | undefined;
  readonly filterAriaLabel?: string | undefined;
  readonly clearFilterLabel?: string | undefined;
  readonly kinds?: Partial<Record<StructuredChangeKind, string>> | undefined;
  readonly provenance?: Partial<Record<StructuredDiffProvenance, string>> | undefined;
  readonly inspectFullValues?: string | undefined;
  readonly copy?: string | undefined;
  readonly copied?: string | undefined;
}

export type StructuredDiffProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  readonly before?: unknown;
  readonly after?: unknown;
  readonly changes?: readonly StructuredChange[] | undefined;
  readonly diffOptions?: DiffStructuredOptions | undefined;
  readonly labelForPath?: ((path: string) => string) | undefined;
  readonly provenanceByPath?: Readonly<Record<string, StructuredDiffProvenance>> | undefined;
  readonly renderActions?: ((change: StructuredChange) => ReactNode) | undefined;
  /** Show path filter input when change count reaches this threshold (default: 6). */
  readonly filterThreshold?: number | undefined;
  readonly labels?: StructuredDiffLabels | undefined;
};

const KIND_TONE: Record<StructuredChangeKind, NonNullable<BadgeProps["tone"]>> = {
  added: "success",
  removed: "danger",
  changed: "warning",
};

const DEFAULT_KINDS: Record<StructuredChangeKind, string> = {
  added: "Added",
  removed: "Removed",
  changed: "Changed",
};

const DEFAULT_PROVENANCE: Record<StructuredDiffProvenance, string> = {
  human: "Human edited",
  ai: "AI proposed",
  system: "System",
};

function formatPreview(value: unknown): string {
  if (value === undefined) return "∅";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 90 ? `${text.slice(0, 90)}…` : text;
}

function isLongValue(value: unknown): boolean {
  if (value === undefined) return false;
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 90;
}

/**
 * Secret-safe structured object diff viewer backed by `diffStructuredObjects`
 * (`redactSensitive` enabled by default). Supports provenance tags (Human/AI/System),
 * long-value `JsonInspector` expansion, path filtering, and per-change actions.
 */
/**
 * Structured object leaf-field diff with automatic secret redaction, search filtering,
 * and Human/AI/System provenance badges.
 *
 * - **When to use**: reviewing structured config/record changes before or after a mutation.
 * - **Instead use `DiffView`** (`@awaken/ui/core`) for raw text/code or unified git diffs.
 * - **Instead use `AiPatchPreview`** (`@awaken/ui/ai`) for interactive checkbox-selectable AI field patches.
 */
export function StructuredDiff({
  before,
  after,
  changes: suppliedChanges,
  diffOptions,
  labelForPath,
  provenanceByPath,
  renderActions,
  filterThreshold = 6,
  labels,
  className,
  ...props
}: StructuredDiffProps) {
  const uiLabels = useUiLabels();
  const [query, setQuery] = useState("");
  const allChanges = useMemo(
    () => suppliedChanges ?? diffStructuredObjects(before, after, diffOptions),
    [after, before, diffOptions, suppliedChanges],
  );

  const visibleChanges = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return allChanges;
    return allChanges.filter((change) => {
      const label = labelForPath ? labelForPath(change.path) : change.path;
      return change.path.toLocaleLowerCase().includes(normalized)
        || label.toLocaleLowerCase().includes(normalized);
    });
  }, [allChanges, labelForPath, query]);

  const sdLabels = uiLabels.structuredDiff;
  if (allChanges.length === 0) {
    return (
      <p className={cx("ui-structured-diff__empty", className)} {...props}>
        {labels?.empty ?? sdLabels?.empty ?? uiLabels.empty ?? "No differences"}
      </p>
    );
  }

  return (
    <div className={cx("ui-structured-diff", className)} {...props}>
      {allChanges.length >= filterThreshold ? (
        <SearchField
          value={query}
          onSearch={setQuery}
          debounceMs={150}
          ariaLabel={labels?.filterAriaLabel ?? sdLabels?.filterAriaLabel ?? "Filter changed fields"}
          placeholder={labels?.filterPlaceholder ?? sdLabels?.filterPlaceholder ?? "Filter changed fields…"}
          labels={{
            search: labels?.filterAriaLabel ?? sdLabels?.filterAriaLabel ?? "Filter changed fields",
            clear: labels?.clearFilterLabel ?? sdLabels?.clearFilterLabel ?? uiLabels.clearSearch ?? "Clear search",
          }}
        />
      ) : null}

      {visibleChanges.length === 0 ? (
        <p className="ui-structured-diff__empty">{labels?.noMatches ?? sdLabels?.noMatches ?? uiLabels.noMatches ?? "No matching changes"}</p>
      ) : (
        <ul className="ui-structured-diff__list">
          {visibleChanges.map((change) => {
            const label = labelForPath ? labelForPath(change.path) : change.path;
            const kindLabel = labels?.kinds?.[change.kind] ?? sdLabels?.kinds?.[change.kind] ?? DEFAULT_KINDS[change.kind];
            const provenance = provenanceByPath?.[change.path];
            const provenanceLabel = provenance
              ? (labels?.provenance?.[provenance] ?? sdLabels?.provenance?.[provenance] ?? DEFAULT_PROVENANCE[provenance])
              : undefined;
            const showInspector = isLongValue(change.before) || isLongValue(change.after);
            return (
              <li
                key={change.path}
                className="ui-structured-diff__item"
                data-kind={change.kind}
              >
                <div className="ui-structured-diff__head">
                  <Badge tone={KIND_TONE[change.kind]}>{kindLabel}</Badge>
                  <strong className="ui-structured-diff__label">{label}</strong>
                  {label !== change.path ? (
                    <code className="ui-structured-diff__path" dir="ltr">{change.path}</code>
                  ) : null}
                  {provenanceLabel ? (
                    <Badge tone={provenance === "human" ? "info" : "neutral"}>{provenanceLabel}</Badge>
                  ) : null}
                </div>
                <div className="ui-structured-diff__values">
                  <code className="ui-structured-diff__before" dir="ltr">{formatPreview(change.before)}</code>
                  <span aria-hidden="true">→</span>
                  <code className="ui-structured-diff__after" dir="ltr">{formatPreview(change.after)}</code>
                </div>
                {showInspector ? (
                  <JsonInspector
                    collapsed
                    value={{ path: change.path, kind: change.kind, before: change.before, after: change.after }}
                    labels={{
                      summary: labels?.inspectFullValues ?? sdLabels?.inspectFullValues ?? "Compare full values",
                      copy: labels?.copy ?? sdLabels?.copy ?? uiLabels.copy ?? "Copy",
                      copied: labels?.copied ?? sdLabels?.copied ?? uiLabels.copied ?? "Copied",
                    }}
                  />
                ) : null}
                {renderActions ? (
                  <div className="ui-structured-diff__actions">{renderActions(change)}</div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
