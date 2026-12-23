import { useMemo, useState, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../../internal/cx.js";
import { Button } from "../primitives/button.js";
import { CopyButton } from "../primitives/copy-button.js";
import { useUiLabels } from "../primitives/ui-labels.js";

export type DiffLineKind = "header" | "hunk" | "add" | "del" | "ctx";

export interface DiffRow {
  readonly kind: DiffLineKind;
  readonly lineNo: number;
  readonly oldNo?: number;
  readonly newNo?: number;
  readonly text: string;
}

export interface DiffAnnotation {
  readonly id: string;
  readonly lineNo: number;
  readonly author: ReactNode;
  readonly body: ReactNode;
}

export interface DiffViewLabels {
  readonly unchanged?: ReactNode;
  readonly copy?: string;
  readonly copied?: string;
  readonly addAnnotationAriaLabel?: string;
  readonly annotationPlaceholder?: string;
  readonly submitAnnotation?: ReactNode;
  readonly cancelAnnotation?: ReactNode;
}

export interface DiffViewProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  readonly title?: ReactNode;
  readonly unifiedDiff?: string;
  readonly beforeText?: string;
  readonly afterText?: string;
  readonly beforeLabel?: ReactNode;
  readonly afterLabel?: ReactNode;
  readonly maxHeight?: number;
  readonly copyIcon?: ReactNode;
  readonly copiedIcon?: ReactNode;
  readonly annotations?: readonly DiffAnnotation[];
  readonly onAddAnnotation?: (lineNo: number, lineText: string, body: string) => void;
  readonly labels?: DiffViewLabels;
}

export function parseUnifiedDiff(diff: string): { rows: DiffRow[]; added: number; removed: number } {
  const lines = diff.replace(/\r\n/g, "\n").split("\n");
  let added = 0;
  let removed = 0;
  const rows: DiffRow[] = lines.map((line, idx) => {
    if (line.startsWith("diff ") || line.startsWith("index ") || line.startsWith("--- ") || line.startsWith("+++ ")) {
      return { kind: "header", lineNo: idx + 1, text: line };
    }
    if (line.startsWith("@@")) {
      return { kind: "hunk", lineNo: idx + 1, text: line };
    }
    if (line.startsWith("+")) {
      added++;
      return { kind: "add", lineNo: idx + 1, text: line };
    }
    if (line.startsWith("-")) {
      removed++;
      return { kind: "del", lineNo: idx + 1, text: line };
    }
    return { kind: "ctx", lineNo: idx + 1, text: line };
  });
  return { rows, added, removed };
}

export function computeLineDiff(beforeText: string, afterText: string): { rows: DiffRow[]; added: number; removed: number } {
  const a = beforeText.replace(/\r\n/g, "\n").split("\n");
  const b = afterText.replace(/\r\n/g, "\n").split("\n");
  const m = a.length;
  const n = b.length;

  // Guard against quadratic blowup on very large documents
  if (m * n > 250_000) {
    const fallback: DiffRow[] = [];
    const maxLen = Math.max(m, n);
    let added = 0;
    let removed = 0;
    for (let i = 0; i < maxLen; i++) {
      if (a[i] === b[i]) {
        if (a[i] !== undefined) fallback.push({ kind: "ctx", lineNo: fallback.length + 1, oldNo: i + 1, newNo: i + 1, text: ` ${a[i]}` });
      } else {
        if (a[i] !== undefined) { removed++; fallback.push({ kind: "del", lineNo: fallback.length + 1, oldNo: i + 1, text: `-${a[i]}` }); }
        if (b[i] !== undefined) { added++; fallback.push({ kind: "add", lineNo: fallback.length + 1, newNo: i + 1, text: `+${b[i]}` }); }
      }
    }
    return { rows: fallback, added, removed };
  }

  const cols = n + 1;
  const dp = new Int32Array((m + 1) * cols);
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i * cols + j] =
        a[i] === b[j]
          ? (dp[(i + 1) * cols + (j + 1)] ?? 0) + 1
          : Math.max(dp[(i + 1) * cols + j] ?? 0, dp[i * cols + (j + 1)] ?? 0);
    }
  }

  const rows: DiffRow[] = [];
  let i = 0;
  let j = 0;
  let added = 0;
  let removed = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      rows.push({ kind: "ctx", lineNo: rows.length + 1, oldNo: i + 1, newNo: j + 1, text: ` ${a[i] ?? ""}` });
      i++;
      j++;
    } else if ((dp[(i + 1) * cols + j] ?? 0) >= (dp[i * cols + (j + 1)] ?? 0)) {
      removed++;
      rows.push({ kind: "del", lineNo: rows.length + 1, oldNo: i + 1, text: `-${a[i] ?? ""}` });
      i++;
    } else {
      added++;
      rows.push({ kind: "add", lineNo: rows.length + 1, newNo: j + 1, text: `+${b[j] ?? ""}` });
      j++;
    }
  }
  while (i < m) { removed++; rows.push({ kind: "del", lineNo: rows.length + 1, oldNo: i + 1, text: `-${a[i]}` }); i++; }
  while (j < n) { added++; rows.push({ kind: "add", lineNo: rows.length + 1, newNo: j + 1, text: `+${b[j]}` }); j++; }
  return { rows, added, removed };
}

/**
 * Product-neutral unified / line-by-line diff viewer with optional inline annotations
 * and shared CopyButton clipboard handling.
 */
/**
 * Line-by-line text/code or unified-patch diff viewer with optional line annotations.
 *
 * - **When to use**: source code, prompts, config text, or unified git patches.
 * - **Instead use `StructuredDiff`** (`@awaken/ui/workbench`) for JSON/object leaf-field diffs with automatic secret redaction and Human/AI provenance.
 * - **Instead use `AiPatchPreview`** (`@awaken/ui/ai`) for selectable AI form-field patch proposals.
 */
export function DiffView({
  title,
  unifiedDiff,
  beforeText,
  afterText,
  beforeLabel,
  afterLabel,
  maxHeight = 380,
  copyIcon,
  copiedIcon,
  annotations = [],
  onAddAnnotation,
  labels,
  className,
  ...props
}: DiffViewProps) {
  const uiLabels = useUiLabels();
  const [replyLine, setReplyLine] = useState<number | null>(null);
  const [draft, setDraft] = useState("");

  const isTextPair = unifiedDiff === undefined;
  const { rows, added, removed } = useMemo(() => {
    if (unifiedDiff !== undefined) return parseUnifiedDiff(unifiedDiff);
    return computeLineDiff(beforeText ?? "", afterText ?? "");
  }, [unifiedDiff, beforeText, afterText]);

  const rawCopyValue = unifiedDiff ?? rows.map((r) => r.text).join("\n");
  const isUnchanged = isTextPair && added === 0 && removed === 0;

  return (
    <div {...props} className={cx("ui-diff-view", className)}>
      <div className="ui-diff-view__header">
        <div className="ui-diff-view__lead">
          {title ? <strong className="ui-diff-view__title">{title}</strong> : null}
          {beforeLabel || afterLabel ? (
            <span className="ui-diff-view__compare">
              {beforeLabel} → {afterLabel}
            </span>
          ) : null}
          <span className="ui-diff-view__stat" data-tone="add">+{added}</span>
          <span className="ui-diff-view__stat" data-tone="del">-{removed}</span>
        </div>
        {labels?.copy && labels?.copied ? (
          <CopyButton
            value={rawCopyValue}
            label={labels.copy}
            copiedLabel={labels.copied}
            icon={copyIcon}
            copiedIcon={copiedIcon}
          />
        ) : null}
      </div>

      {isUnchanged ? (
        <div className="ui-diff-view__empty">{labels?.unchanged ?? "—"}</div>
      ) : (
        <div className="ui-diff-view__body" style={{ maxHeight }}>
          {rows.map((row) => {
            const lineAnnotations = annotations.filter((a) => a.lineNo === row.lineNo);
            const annotatable = Boolean(onAddAnnotation && row.kind !== "header" && row.kind !== "hunk");
            return (
              <div key={row.lineNo}>
                <div className="ui-diff-view__row" data-kind={row.kind}>
                  <span className="ui-diff-view__gutter">
                    {isTextPair ? (row.oldNo ?? "") : row.lineNo}
                  </span>
                  {isTextPair ? (
                    <span className="ui-diff-view__gutter">{row.newNo ?? ""}</span>
                  ) : null}
                  {onAddAnnotation ? (
                    <span className="ui-diff-view__action-col">
                      {annotatable ? (
                        <button
                          type="button"
                          className="ui-diff-view__add-btn"
                          aria-label={labels?.addAnnotationAriaLabel ?? `+${row.lineNo}`}
                          onClick={() => {
                            setReplyLine(replyLine === row.lineNo ? null : row.lineNo);
                            setDraft("");
                          }}
                        >
                          +
                        </button>
                      ) : null}
                    </span>
                  ) : null}
                  <span className="ui-diff-view__code">{row.text || " "}</span>
                </div>

                {lineAnnotations.map((ann) => (
                  <div key={ann.id} className="ui-diff-view__annotation">
                    <strong>{ann.author}:</strong> {ann.body}
                  </div>
                ))}

                {replyLine === row.lineNo && onAddAnnotation ? (
                  <form
                    className="ui-diff-view__composer"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!draft.trim()) return;
                      onAddAnnotation(row.lineNo, row.text, draft.trim());
                      setDraft("");
                      setReplyLine(null);
                    }}
                  >
                    <input
                      autoFocus
                      className="ui-input ui-diff-view__input"
                      placeholder={labels?.annotationPlaceholder ?? ""}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                    />
                    <Button type="submit" size="sm" variant="primary" disabled={!draft.trim()}>
                      {labels?.submitAnnotation ?? uiLabels.submit ?? "Submit"}
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setReplyLine(null)}>
                      {labels?.cancelAnnotation ?? uiLabels.cancel ?? "Cancel"}
                    </Button>
                  </form>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
