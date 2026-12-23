import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Drawer } from "../core/overlays/drawer.js";
import { cx } from "../internal/cx.js";
import { Button } from "../core/primitives/button.js";

export interface AuthoringHeaderProps {
  readonly backLabel: string;
  readonly backIcon?: ReactNode;
  readonly onBack: () => void;
  readonly identity: ReactNode;
  readonly name: string;
  readonly nameLabel: string;
  readonly onNameChange: (value: string) => void;
  readonly nameSize?: number;
  readonly placeholder?: string;
  readonly metadata?: ReactNode;
  readonly windowed: boolean;
  readonly onWindowedChange: (windowed: boolean) => void;
  readonly maximizeLabel: string;
  readonly maximizeIcon?: ReactNode;
  readonly restoreLabel: string;
  readonly restoreIcon?: ReactNode;
  readonly closeLabel: string;
  readonly closeIcon?: ReactNode;
  readonly actionButtonClassName?: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

export function AuthoringHeader({
  backLabel,
  backIcon,
  onBack,
  identity,
  name,
  nameLabel,
  onNameChange,
  nameSize,
  placeholder,
  metadata,
  windowed,
  onWindowedChange,
  maximizeLabel,
  maximizeIcon,
  restoreLabel,
  restoreIcon,
  closeLabel,
  closeIcon,
  actionButtonClassName,
  onClose,
  children,
}: AuthoringHeaderProps) {
  const windowLabel = windowed ? maximizeLabel : restoreLabel;
  return (
    <header className="ui-authoring-header">
      <button className="ui-authoring-header__back" onClick={onBack} type="button">
        {backIcon} {backLabel}
      </button>
      {identity}
      <input
        aria-label={nameLabel}
        className="ui-authoring-header__name"
        onChange={(event) => onNameChange(event.target.value)}
        placeholder={placeholder}
        size={nameSize}
        value={name}
      />
      {metadata}
      <span className="ui-authoring-header__spacer" />
      <div className="ui-authoring-header__actions">
        <Button
          aria-label={windowLabel}
          className={actionButtonClassName}
          icon={windowed ? maximizeIcon : restoreIcon}
          onClick={() => onWindowedChange(!windowed)}
          size="sm"
          title={windowLabel}
          variant="icon"
        />
        {children}
        <Button
          aria-label={closeLabel}
          className={actionButtonClassName}
          icon={closeIcon}
          onClick={onClose}
          size="sm"
          title={closeLabel}
          variant="icon"
        />
      </div>
    </header>
  );
}

export interface AuthoringGuideStep<Key extends string> {
  readonly key: Key;
  readonly label: ReactNode;
  readonly complete: boolean;
}

export interface AuthoringGuideProps<Key extends string> {
  readonly label: string;
  readonly steps: ReadonlyArray<AuthoringGuideStep<Key>>;
  readonly onSelect: (key: Key) => void;
  readonly completeIcon?: ReactNode;
  readonly incompleteIcon?: ReactNode;
  readonly blocked?: ReactNode;
  readonly className?: string;
}

export function AuthoringGuide<Key extends string>({
  label,
  steps,
  onSelect,
  completeIcon,
  incompleteIcon,
  blocked,
  className,
}: AuthoringGuideProps<Key>) {
  const currentIndex = Math.max(0, steps.findIndex((step) => !step.complete));
  return (
    <nav aria-label={label} className={cx("ui-authoring-guide", className)}>
      {steps.map((step, index) => (
        <button
          className={cx(
            "ui-authoring-guide__step",
            step.complete && "is-complete",
            index === currentIndex && "is-current",
          )}
          key={step.key}
          onClick={() => onSelect(step.key)}
          type="button"
        >
          {step.complete ? completeIcon : incompleteIcon}
          <span>{index + 1}. {step.label}</span>
        </button>
      ))}
      {blocked ? <span className="ui-authoring-guide__blocked">{blocked}</span> : null}
    </nav>
  );
}

export type DesignWorkbenchMode = "describe" | "design" | "test" | "review";

export interface DesignWorkbenchLabels {
  readonly mode: string;
  readonly describe: string;
  readonly design: string;
  readonly review: string;
  readonly rail: string;
  readonly editor: string;
  readonly reviewPanel: string;
  readonly test?: string;
  readonly testPanel?: string;
  readonly showRail?: string;
  readonly hideRail?: string;
}

export interface DesignWorkbenchProps {
  readonly mode: DesignWorkbenchMode;
  readonly onModeChange: (mode: DesignWorkbenchMode) => void;
  readonly labels: DesignWorkbenchLabels;
  readonly rail: ReactNode;
  readonly editor: ReactNode;
  readonly review: ReactNode;
  readonly test?: ReactNode;
  readonly footer?: ReactNode;
  readonly railPosition?: "start" | "end";
  /** Initial presentation preference only; omitted retains the expanded rail.
   * Describe always reveals the mounted rail. Later prop changes never reset
   * the user's preference or the caller-owned content. */
  readonly defaultRailCollapsed?: boolean | undefined;
  /** Optional controlled rail collapse state. Describe still reveals the rail while active. */
  readonly railCollapsed?: boolean | undefined;
  /** Called whenever the user or compact-entry collapse updates the rail state. */
  readonly onRailCollapsedChange?: ((collapsed: boolean) => void) | undefined;
  /** Automatically collapse the rail when entering compact layout outside Describe mode. */
  readonly collapseRailOnCompactEntry?: boolean | undefined;
  /** Preferred and minimum dock reading width, in CSS pixels. */
  readonly railWidth?: number | undefined;
  readonly className?: string | undefined;
}

/**
 * Product-neutral natural-language authoring composition.
 *
 * Products own conversation transport, candidate state, drafts, validation,
 * authorization and every durable action. This component owns only the shared
 * desktop split and controlled Describe / Design / Test / Review views. Long
 * forms retain a reachable mode bar and a bounded desktop assistant rail.
 */
export function DesignWorkbench({
  mode,
  onModeChange,
  labels,
  rail,
  editor,
  review,
  test,
  footer,
  railPosition = "start",
  defaultRailCollapsed = false,
  railCollapsed: controlledRailCollapsed,
  onRailCollapsedChange,
  collapseRailOnCompactEntry = false,
  railWidth,
  className,
}: DesignWorkbenchProps) {
  const [uncontrolledRailCollapsed, setUncontrolledRailCollapsed] = useState(defaultRailCollapsed);
  const railCollapsed = controlledRailCollapsed ?? uncontrolledRailCollapsed;
  const setRailCollapsed = (next: boolean) => {
    if (controlledRailCollapsed === undefined) setUncontrolledRailCollapsed(next);
    onRailCollapsedChange?.(next);
  };
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const [compact, setCompact] = useState(false);
  const wasCompactRef = useRef(false);
  const railElement = useRef<HTMLDivElement | null>(null);
  const selectedWidth = railWidth && Number.isFinite(railWidth) && railWidth > 0 ? railWidth : undefined;
  const railStyle = selectedWidth ? {
    "--ui-design-rail-width": `${selectedWidth}px`,
    "--ui-design-rail-min-width": `${selectedWidth}px`,
  } as CSSProperties : undefined;
  const hasTest = test !== undefined && Boolean(labels.test && labels.testPanel);
  const activeMode = mode === "test" && !hasTest ? "design" : mode;
  useLayoutEffect(() => {
    if (!element) return;
    const measure = () => {
      const available = element.getBoundingClientRect().width;
      if (available <= 0) return;
      const rootSize = parseFloat(getComputedStyle(element.ownerDocument.documentElement).fontSize) || 16;
      const minimumRail = selectedWidth ?? (railElement.current
        ? parseFloat(getComputedStyle(railElement.current).minInlineSize) || 16 * rootSize : 16 * rootSize);
      const gap = parseFloat(getComputedStyle(element).columnGap) || 0;
      const nextCompact = available < minimumRail + 25 * rootSize + gap;
      setCompact(nextCompact);
      if (collapseRailOnCompactEntry && nextCompact && !wasCompactRef.current && activeMode !== "describe" && !railCollapsed) {
        if (controlledRailCollapsed === undefined) setUncontrolledRailCollapsed(true);
        onRailCollapsedChange?.(true);
      }
      wasCompactRef.current = nextCompact;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [activeMode, collapseRailOnCompactEntry, controlledRailCollapsed, element, onRailCollapsedChange, railCollapsed, selectedWidth]);
  // A product can open Describe after a repair/test request. Derive its visible
  // rail from the controlled mode, not just the mode bar's click handler.
  const collapsed = activeMode !== "describe" && railCollapsed;
  const modes: readonly DesignWorkbenchMode[] = hasTest
    ? ["describe", "design", "test", "review"]
    : ["describe", "design", "review"];
  return (
    <div
      className={cx("ui-design-workbench", className)}
      ref={setElement}
      style={railStyle}
      data-compact={compact || undefined}
      data-mode={activeMode}
      data-rail-position={railPosition}
      data-rail-collapsed={collapsed || undefined}
    >
      <div aria-label={labels.mode} className="ui-design-workbench__modes" role="group">
        {modes.map((item) => (
          <button
            aria-pressed={activeMode === item}
            className="ui-design-workbench__mode"
            key={item}
            onClick={() => {
              if (item === "describe") setRailCollapsed(false);
              onModeChange(item);
            }}
            type="button"
          >
            {labels[item]}
          </button>
        ))}
        {labels.showRail && labels.hideRail ? <Button
          className="ui-design-workbench__rail-toggle"
          aria-expanded={!collapsed}
          onClick={() => {
            setRailCollapsed(!collapsed);
            if (activeMode === "describe") onModeChange("design");
          }}
          size="sm"
          variant="ghost"
        >{collapsed ? labels.showRail : labels.hideRail}</Button> : null}
      </div>
      <Drawer
        open={!collapsed}
        keepMounted
        presentation={compact ? "overlay" : "inline"}
        inlineContainer={element ?? undefined}
        ref={railElement}
        title={labels.rail}
        closeLabel={labels.hideRail ?? labels.design}
        side={railPosition}
        className="ui-design-workbench__rail"
        classes={{ header: "ui-design-workbench__rail-header", body: "ui-design-workbench__rail-body" }}
        style={railStyle}
        data-design-pane="describe"
        onOpenChange={(open) => {
          if (open) { setRailCollapsed(false); return; }
          setRailCollapsed(true);
          if (activeMode === "describe") onModeChange("design");
        }}
      >{rail}</Drawer>
      <section
        aria-label={labels.editor}
        className="ui-design-workbench__pane ui-design-workbench__editor"
        data-design-pane="design"
        hidden={activeMode === "test" || activeMode === "review"}
      >
        {editor}
      </section>
      {hasTest ? <section
        aria-label={labels.testPanel}
        className="ui-design-workbench__pane ui-design-workbench__test"
        data-design-pane="test"
        hidden={activeMode !== "test"}
      >{test}</section> : null}
      <section
        aria-label={labels.reviewPanel}
        className="ui-design-workbench__pane ui-design-workbench__review"
        data-design-pane="review"
        hidden={activeMode !== "review"}
      >
        {review}
      </section>
      {footer ? <footer className="ui-design-workbench__footer">{footer}</footer> : null}
    </div>
  );
}
