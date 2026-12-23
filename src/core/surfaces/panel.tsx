import type { HTMLAttributes } from "react";
import { cx } from "../../internal/cx.js";

export type PanelProps = HTMLAttributes<HTMLElement> & {
  /** `"agent"` is a legacy alias for `"accent"`. */
  readonly accent?: "plain" | "accent" | "agent";
};

/**
 * Legacy aside surface wrapper.
 *
 * @deprecated Use `Card` for bordered content sections, or `AdaptiveDetailPanel` / `Drawer` for side panels. Scheduled for removal in `1.0.0`.
 */
export function Panel({ accent = "plain", className, ...props }: PanelProps) {
  return <aside {...props} className={cx("ui-panel", (accent === "agent" || accent === "accent") && "ui-panel--agent", className)} />;
}
/** @deprecated Use `CardHeader` instead. Scheduled for removal in `1.0.0`. */
export function PanelHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cx("ui-panel__header", className)} />;
}
/** @deprecated Use `CardBody` instead. Scheduled for removal in `1.0.0`. */
export function PanelBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cx("ui-panel__body", className)} />;
}
