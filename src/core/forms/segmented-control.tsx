import type { CSSProperties, ReactNode } from "react";
import { cx } from "../../internal/cx.js";

export type SegmentedControlSize = "sm" | "md";
export type SegmentedControlRole = "group" | "radiogroup" | "tablist";

export type SegmentedControlOption<T> = {
  readonly value: T;
  readonly label: ReactNode;
  readonly icon?: ReactNode | undefined;
  readonly badge?: ReactNode | undefined;
  readonly ariaLabel?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly testId?: string | undefined;
};

export type SegmentedControlProps<T extends string | number | boolean> = {
  readonly options: ReadonlyArray<SegmentedControlOption<T>>;
  readonly value: T;
  readonly onChange: (value: T) => void;
  readonly size?: SegmentedControlSize | undefined;
  /** Semantic ARIA role: `"group"` (default, `aria-pressed`), `"radiogroup"` (`aria-checked`), or `"tablist"` (`aria-selected`). */
  readonly role?: SegmentedControlRole | undefined;
  readonly className?: string | undefined;
  readonly buttonClassName?: string | undefined;
  readonly activeClassName?: string | undefined;
  readonly inactiveClassName?: string | undefined;
  readonly buttonStyle?: CSSProperties | undefined;
  readonly as?: "div" | "span" | undefined;
  readonly ariaLabel?: string | undefined;
  readonly activeDataAttribute?: `data-${string}` | undefined;
  readonly "data-testid"?: string | undefined;
};

export function SegmentedControl<T extends string | number | boolean>({
  options,
  value,
  onChange,
  size = "md",
  role = "group",
  className,
  buttonClassName,
  activeClassName,
  inactiveClassName,
  buttonStyle,
  as: Container = "div",
  ariaLabel,
  activeDataAttribute,
  "data-testid": testId,
}: SegmentedControlProps<T>) {
  return (
    <Container
      className={cx("ui-segmented", className)}
      data-size={size}
      data-testid={testId}
      role={role}
      aria-label={ariaLabel}
    >
      {options.map((option) => {
        const active = option.value === value;
        const activeData = activeDataAttribute
          ? { [activeDataAttribute]: active || undefined }
          : {};
        const itemRoleProps =
          role === "radiogroup"
            ? { role: "radio" as const, "aria-checked": active }
            : role === "tablist"
              ? { role: "tab" as const, "aria-selected": active }
              : { "aria-pressed": active };

        return (
          <button
            {...activeData}
            {...itemRoleProps}
            key={String(option.value)}
            type="button"
            className={cx(
              "ui-segmented__btn",
              buttonClassName,
              active ? cx("is-active", activeClassName) : inactiveClassName,
            )}
            data-active={active ? "true" : "false"}
            data-testid={option.testId}
            style={buttonStyle}
            aria-label={option.ariaLabel}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
          >
            {option.icon ? <span className="ui-segmented__icon" aria-hidden="true">{option.icon}</span> : null}
            <span>{option.label}</span>
            {option.badge !== undefined ? <span className="ui-segmented__badge">{option.badge}</span> : null}
          </button>
        );
      })}
    </Container>
  );
}
