import type { HTMLAttributes, ReactNode, Ref } from "react";
import { X } from "../../icons/index.js";
import { cx } from "../../internal/cx.js";
import { useUiLabels } from "../primitives/ui-labels.js";

/** Canonical product-neutral semantic tones for badges, status pills, and chips. */
export type CoreUiTone = "neutral" | "info" | "success" | "warning" | "danger";

/**
 * Legacy product-oriented tone aliases retained for backward compatibility.
 * @deprecated Map domain states to `CoreUiTone` (`"neutral" | "info" | "success" | "warning" | "danger"`). Scheduled for removal in `1.0.0`.
 */
export type LegacyUiTone = "agent" | "status" | "priority";

export type UiTone = CoreUiTone | LegacyUiTone;

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  readonly tone?: UiTone;
  readonly ref?: Ref<HTMLSpanElement> | undefined;
};

/**
 * Compact count or short categorical counter (e.g. `3`, `v2`, `BETA`).
 *
 * - **When to use**: numeric counts, compact identifiers, or tabular counters.
 * - **Instead use `StatusPill`** for lifecycle/health states (`Running`, `Failed`, `Ready`).
 * - **Instead use `Chip`** for filter tokens, tags with leading icons, or removable items.
 */
export function Badge({ children, className, tone = "neutral", ref, ...props }: BadgeProps) {
  return <span {...props} ref={ref} className={cx("ui-badge", `ui-badge--${tone}`, className)}>{children}</span>;
}

/**
 * Semantic lifecycle or health status pill (`Running`, `Degraded`, `Approved`).
 *
 * - **When to use**: read-only semantic state indicators.
 * - **Instead use `Badge`** for short numeric counters or compact tags.
 * - **Instead use `Chip`** for metadata/filter tokens with icons or removal buttons.
 * - **Instead use `StreamConnectionPill`** for live SSE/WebSocket/polling transport status.
 */
export function StatusPill({ children, className, tone = "neutral", ref, ...props }: BadgeProps) {
  return <span {...props} ref={ref} className={cx("ui-status-pill", `ui-status-pill--${tone}`, className)}>{children}</span>;
}

export type ChipProps = BadgeProps & {
  readonly icon?: ReactNode;
  /** Optional removal handler; renders a native icon button inside the chip. */
  readonly onRemove?: (() => void) | undefined;
  /** Accessible label for the remove button (falls back to `UiLabelsProvider.close` / `"Remove"`). */
  readonly removeLabel?: string | undefined;
  readonly disabled?: boolean | undefined;
};

/**
 * Metadata or active-filter token with optional leading icon and optional remove action.
 *
 * - **When to use**: applied filters, selected tags, or icon-prefixed attribute tokens.
 * - **Instead use `StatusPill`** for static lifecycle/health status labels.
 * - **Instead use `Badge`** for compact counts or short categorical labels.
 */
export function Chip({
  children,
  className,
  disabled = false,
  icon,
  onRemove,
  removeLabel,
  tone = "neutral",
  ref,
  ...props
}: ChipProps) {
  const uiLabels = useUiLabels();
  const resolvedRemoveLabel = removeLabel ?? uiLabels.close ?? "Remove";
  return (
    <span
      {...props}
      ref={ref}
      className={cx("ui-chip", `ui-chip--${tone}`, className)}
      data-removable={onRemove ? "true" : undefined}
    >
      {icon}
      <span>{children}</span>
      {onRemove ? (
        <button
          type="button"
          className="ui-chip__remove"
          aria-label={resolvedRemoveLabel}
          disabled={disabled}
          onClick={onRemove}
        >
          <X aria-hidden="true" size={12} />
        </button>
      ) : null}
    </span>
  );
}
