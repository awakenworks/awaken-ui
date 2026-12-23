import type { HTMLAttributes, ReactNode } from "react";
import { Drawer } from "../core/overlays/drawer.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import { useMediaQuery } from "../headless/adaptive-detail-panel.js";
import { cx } from "../internal/cx.js";

export interface AppShellLabels {
  readonly sidebarLabel?: string | undefined;
  readonly mobileNavTitle?: string | undefined;
  readonly mobileNavCloseLabel?: string | undefined;
  readonly asideLabel?: string | undefined;
}

export interface AppShellProps extends HTMLAttributes<HTMLDivElement> {
  /** Top header bar slot (e.g. `SuiteHeaderBar`). */
  readonly header?: ReactNode | undefined;
  /** Primary navigation sidebar slot. */
  readonly sidebar?: ReactNode | undefined;
  /** Optional footer slot pinned to the bottom of the desktop sidebar (e.g. collapse toggle). */
  readonly sidebarFooter?: ReactNode | undefined;
  /** Optional trailing dock/inspector panel rendered beside `<main>`. */
  readonly aside?: ReactNode | undefined;
  /** Main content rendered inside the `<main>` landmark. */
  readonly children: ReactNode;
  /** Collapse desktop sidebar to its compact icon-rail width. */
  readonly collapsed?: boolean | undefined;
  /** Hide the sidebar for full-bleed views (e.g. immersive canvas or chat). */
  readonly immersive?: boolean | undefined;
  /** Console density mode applied to the workspace region. */
  readonly density?: "comfortable" | "compact" | undefined;
  /** Media query below which the sidebar switches to a mobile `Drawer`. Defaults to `(max-width: 768px)`. */
  readonly mobileBreakpoint?: string | undefined;
  /** Controlled open state for the mobile navigation drawer. */
  readonly mobileSidebarOpen?: boolean | undefined;
  readonly onMobileSidebarOpenChange?: ((open: boolean) => void) | undefined;
  readonly labels?: AppShellLabels | undefined;
}

const DEFAULT_MOBILE_QUERY = "(max-width: 768px)";

/**
 * Product-neutral responsive application shell layout (`header`, collapsible
 * `sidebar`, `main`, optional trailing `aside`, and automatic mobile `Drawer`
 * handoff). Owns spatial layout and `--ui-*` tokens without owning routes,
 * persistence, or product navigation copy.
 */
export function AppShell({
  header,
  sidebar,
  sidebarFooter,
  aside,
  children,
  collapsed = false,
  immersive = false,
  density,
  mobileBreakpoint = DEFAULT_MOBILE_QUERY,
  mobileSidebarOpen = false,
  onMobileSidebarOpenChange,
  labels,
  className,
  ...props
}: AppShellProps) {
  const uiLabels = useUiLabels();
  const isMobile = useMediaQuery(mobileBreakpoint);
  const showDesktopSidebar = Boolean(sidebar) && !immersive && !isMobile;
  const showMobileDrawer = Boolean(sidebar) && isMobile && onMobileSidebarOpenChange !== undefined;

  return (
    <div
      {...props}
      className={cx("ui-app-shell", className)}
      data-collapsed={showDesktopSidebar && collapsed ? "true" : undefined}
      data-immersive={immersive ? "true" : undefined}
    >
      {header}
      <div
        className="ui-app-shell__body"
        data-density={density}
        data-has-sidebar={showDesktopSidebar ? "true" : undefined}
        data-has-aside={aside ? "true" : undefined}
      >
        {showDesktopSidebar ? (
          <aside
            className="ui-app-shell__sidebar"
            aria-label={labels?.sidebarLabel ?? "Sidebar navigation"}
          >
            <div className="ui-app-shell__sidebar-scroll">{sidebar}</div>
            {sidebarFooter ? (
              <div className="ui-app-shell__sidebar-footer">{sidebarFooter}</div>
            ) : null}
          </aside>
        ) : null}

        <main className="ui-app-shell__main">{children}</main>

        {aside ? (
          <aside
            className="ui-app-shell__aside"
            aria-label={labels?.asideLabel ?? "Supplemental panel"}
          >
            {aside}
          </aside>
        ) : null}
      </div>

      {showMobileDrawer ? (
        <Drawer
          open={mobileSidebarOpen}
          onOpenChange={onMobileSidebarOpenChange}
          side="start"
          size="sm"
          title={labels?.mobileNavTitle ?? "Navigation"}
          closeLabel={labels?.mobileNavCloseLabel ?? uiLabels.close ?? "Close"}
        >
          {sidebar}
        </Drawer>
      ) : null}
    </div>
  );
}
