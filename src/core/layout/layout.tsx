import type { HTMLAttributes } from "react";
import { cx } from "../../internal/cx.js";

export type LayoutGap = "none" | "xs" | "sm" | "md" | "lg";
export type LayoutAlign = "start" | "center" | "end" | "stretch" | "baseline";
export type LayoutJustify = "start" | "center" | "end" | "between";

export type StackProps = HTMLAttributes<HTMLDivElement> & {
  readonly gap?: LayoutGap | undefined;
  readonly align?: LayoutAlign | undefined;
};

export type ClusterProps = HTMLAttributes<HTMLDivElement> & {
  readonly gap?: LayoutGap | undefined;
  readonly align?: LayoutAlign | undefined;
  readonly justify?: LayoutJustify | undefined;
  readonly nowrap?: boolean | undefined;
};

/**
 * Canonical horizontal action toolbar (`role="toolbar"`).
 * Replaces legacy `Toolbar` / `ToolbarLead` / `ToolbarSpacer`.
 */
export function ToolbarRow({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cx("ui-toolbar", className)} role={props.role ?? "toolbar"} />;
}
export function Stack({ className, gap, align, ...props }: StackProps) {
  return (
    <div
      {...props}
      className={cx("ui-stack", className)}
      data-gap={gap}
      data-align={align}
    />
  );
}
export function Cluster({ className, gap, align, justify, nowrap, ...props }: ClusterProps) {
  return (
    <div
      {...props}
      className={cx("ui-cluster", className)}
      data-gap={gap}
      data-align={align}
      data-justify={justify}
      data-nowrap={nowrap ? "true" : undefined}
    />
  );
}
export function SplitPane({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cx("ui-split-pane", className)} />;
}
