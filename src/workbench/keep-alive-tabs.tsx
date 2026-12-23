import { Activity, useEffect, useState, type ReactNode } from "react";
import { cx } from "../internal/cx.js";
import { Tab, TabList, Tabs } from "../core/navigation/tabs.js";

export interface KeepAliveTabItem<Value extends string = string> {
  readonly value: Value;
  readonly label: ReactNode;
  readonly disabled?: boolean | undefined;
  readonly render: () => ReactNode;
}

export interface KeepAliveTabsProps<Value extends string = string> {
  readonly value: Value;
  readonly onValueChange: (value: Value) => void;
  readonly items: readonly KeepAliveTabItem<Value>[];
  readonly listLabel: string;
  readonly className?: string | undefined;
}

/**
 * Accessible keep-alive tabbed workspace combining `@awaken/ui`'s Base UI `Tabs`
 * (full WAI-ARIA arrow-key roving focus) with React 19.2 `<Activity>`:
 * - Lazily mounts each tab on first visit.
 * - Preserves DOM/form/scroll state on switch while pausing hidden effects and
 *   subscriptions automatically (avoiding `display: none` background polling leaks).
 */
export function KeepAliveTabs<Value extends string = string>({
  value,
  onValueChange,
  items,
  listLabel,
  className,
}: KeepAliveTabsProps<Value>) {
  const activeItem = items.find((item) => item.value === value) ?? items[0];
  const activeValue = activeItem?.value ?? value;
  const [visited, setVisited] = useState<readonly Value[]>(() =>
    activeItem ? [activeItem.value] : [],
  );

  useEffect(() => {
    if (!activeItem) return;
    setVisited((current) =>
      current.includes(activeItem.value) ? current : [...current, activeItem.value],
    );
  }, [activeItem]);

  if (!items.length) return null;

  return (
    <div className={cx("ui-keep-alive-tabs", className)}>
      <Tabs
        value={activeValue}
        onValueChange={(next) => onValueChange(next as Value)}
      >
        <TabList aria-label={listLabel}>
          {items.map((item) => (
            <Tab
              key={item.value}
              value={item.value}
              {...(item.disabled !== undefined ? { disabled: item.disabled } : {})}
            >
              {item.label}
            </Tab>
          ))}
        </TabList>
      </Tabs>

      <div className="ui-keep-alive-tabs__panels">
        {items.map((item) => {
          if (!visited.includes(item.value)) return null;
          const isActive = item.value === activeValue;
          return (
            <Activity key={item.value} mode={isActive ? "visible" : "hidden"}>
              <div
                role="tabpanel"
                aria-hidden={!isActive || undefined}
                className="ui-keep-alive-tabs__panel"
                data-active={isActive ? "true" : "false"}
              >
                {item.render()}
              </div>
            </Activity>
          );
        })}
      </div>
    </div>
  );
}
