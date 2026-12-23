import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../internal/cx.js";

export type StickyActionBarPlacement = "sticky" | "fixed";

export type StickyActionBarProps = HTMLAttributes<HTMLDivElement> & {
  /** Leading status / summary slot (e.g. unsaved indicator or selection count). */
  readonly status?: ReactNode | undefined;
  readonly children: ReactNode;
  readonly placement?: StickyActionBarPlacement | undefined;
  readonly elevated?: boolean | undefined;
  readonly ariaLabel?: string | undefined;
};

/**
 * Product-neutral sticky/fixed bottom action bar:
 * - Keeps primary submission/approval controls reachable on mobile and long forms.
 * - Respects `env(safe-area-inset-bottom)` and logical start/end spacing for LTR/RTL.
 */
export function StickyActionBar({
  status,
  children,
  placement = "sticky",
  elevated = true,
  ariaLabel,
  className,
  ...props
}: StickyActionBarProps) {
  return (
    <div
      {...props}
      className={cx("ui-sticky-action-bar", className)}
      data-placement={placement}
      data-elevated={elevated ? "true" : "false"}
      role={ariaLabel ? "region" : undefined}
      aria-label={ariaLabel}
    >
      {status ? <div className="ui-sticky-action-bar__status">{status}</div> : null}
      <div className="ui-sticky-action-bar__actions">{children}</div>
    </div>
  );
}
