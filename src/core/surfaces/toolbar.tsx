import type { HTMLAttributes } from "react";
import { cx } from "../../internal/cx.js";

/**
 * Legacy surface toolbar wrapper using pre-`ui-` class names.
 *
 * @deprecated Use `ToolbarRow` + `Cluster` from `@awaken/ui/core` instead. Scheduled for removal in `1.0.0`.
 */
export function Toolbar({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cx("surface-toolbar", className)} />;
}
/** @deprecated Use `ToolbarRow` + `Cluster` from `@awaken/ui/core` instead. Scheduled for removal in `1.0.0`. */
export function ToolbarLead({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span {...props} className={cx("surface-toolbar-lead", className)} />;
}
/** @deprecated Use `ToolbarRow` + `Cluster` from `@awaken/ui/core` instead. Scheduled for removal in `1.0.0`. */
export function ToolbarSpacer({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} aria-hidden="true" className={cx("surface-toolbar__spacer", className)} />;
}
