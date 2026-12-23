import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../internal/cx.js";

export type SuiteHeaderSurface = "hub" | "admin" | "ops" | "product";

export interface SuiteHeaderBarProps extends HTMLAttributes<HTMLElement> {
  /** Optional suite product switcher rendered at inline-start (e.g. `SuiteSwitcher`). */
  readonly switcher?: ReactNode | undefined;
  /** Product identity mark & wordmark rendered beside the switcher. */
  readonly brand?: ReactNode | undefined;
  /** Current spatial coordinate context (organization, workspace, surface/role badges). */
  readonly context?: ReactNode | undefined;
  /** Trailing utility controls (command palette trigger, surface bridge, task tray, account menu). */
  readonly actions?: ReactNode | undefined;
  /** Pin header to the top edge using `--ui-z-header`. Defaults to `true`. */
  readonly sticky?: boolean | undefined;
  /** Semantic surface identifier for subtle visual anchoring across Hub, Admin, Ops, and Product views. */
  readonly surface?: SuiteHeaderSurface | undefined;
}

/**
 * Product-neutral L4 cross-suite header coordinate bar shared by Cloud, Agents,
 * and Workforce shells. Owns the 4-segment spatial layout (`switcher`, `brand`,
 * `context`, `actions`), sticky `--ui-z-header` stacking, RTL logical spacing,
 * and responsive wrapping without owning routes or authorization state.
 */
export function SuiteHeaderBar({
  switcher,
  brand,
  context,
  actions,
  sticky = true,
  surface,
  className,
  children,
  ...props
}: SuiteHeaderBarProps) {
  return (
    <header
      {...props}
      className={cx("ui-suite-header", className)}
      data-sticky={sticky ? "true" : undefined}
      data-surface={surface}
    >
      <div className="ui-suite-header__lead">
        {switcher ? <div className="ui-suite-header__switcher">{switcher}</div> : null}
        {brand ? <div className="ui-suite-header__brand">{brand}</div> : null}
        {context ? <div className="ui-suite-header__context">{context}</div> : null}
      </div>
      {children}
      {actions ? <div className="ui-suite-header__actions">{actions}</div> : null}
    </header>
  );
}
