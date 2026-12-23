import { ArrowRight } from "../icons/index.js";
import type { ReactElement, ReactNode } from "react";
import { MenuPopover, type PopoverPlacement } from "../core/overlays/popover.js";

export interface SuiteSwitcherLinkProps {
  readonly href: string;
  readonly className: string;
  readonly role: "menuitem";
  readonly children: ReactNode;
}

export interface SuiteSwitcherProduct {
  readonly id: string;
  readonly label: ReactNode;
  readonly description?: ReactNode;
  readonly href?: string;
  readonly onSelect?: () => void;
  readonly icon?: ReactNode;
  readonly isCurrent?: boolean;
  /** Optional product-owned domain sub-destinations (e.g. Workforce Projects vs Business Data & Actions). */
  readonly subItems?: readonly SuiteSwitcherDestination[] | undefined;
}

export interface SuiteSwitcherDestination {
  readonly id: string;
  readonly label: ReactNode;
  readonly description?: ReactNode;
  readonly href?: string;
  readonly onSelect?: () => void;
  readonly icon?: ReactNode;
}

export interface SuiteSwitcherProps {
  readonly "aria-label": string;
  readonly trigger: ReactElement;
  readonly currentLabel: ReactNode;
  readonly products: readonly SuiteSwitcherProduct[];
  readonly destinations?: readonly SuiteSwitcherDestination[];
  readonly renderLink?: ((props: SuiteSwitcherLinkProps) => ReactNode) | undefined;
  readonly placement?: PopoverPlacement;
}

/**
 * Product-neutral suite navigation presentation.
 *
 * Consumers own every label, icon, URL, SPA router link adapter, and
 * authorization decision. The shared component owns the accessible menu,
 * current-item treatment, focus/keyboard behavior and the one consistent
 * product/destination layout.
 */
export function SuiteSwitcher({
  "aria-label": ariaLabel,
  currentLabel,
  destinations = [],
  placement = "bottom-start",
  products,
  renderLink,
  trigger,
}: SuiteSwitcherProps) {
  const renderActionItem = (
    item: {
      readonly id: string;
      readonly label: ReactNode;
      readonly description?: ReactNode;
      readonly href?: string;
      readonly onSelect?: () => void;
      readonly icon?: ReactNode;
      readonly isCurrent?: boolean;
    },
  ) => {
    if (item.isCurrent || (!item.href && !item.onSelect)) {
      return (
        <div
          aria-current={item.isCurrent ? "page" : undefined}
          aria-disabled="true"
          className="ui-suite-switcher__item"
          data-current={item.isCurrent || undefined}
          key={item.id}
          role="menuitem"
        >
          <SuiteItemContent icon={item.icon} label={item.label} description={item.description} />
        </div>
      );
    }

    const inner = (
      <>
        <SuiteItemContent icon={item.icon} label={item.label} description={item.description} />
        <ArrowRight className="ui-suite-switcher__arrow" />
      </>
    );

    if (item.onSelect && !item.href) {
      return (
        <button
          className="ui-suite-switcher__item"
          key={item.id}
          onClick={item.onSelect}
          role="menuitem"
          type="button"
        >
          {inner}
        </button>
      );
    }

    if (item.href && renderLink) {
      return (
        <span key={item.id} style={{ display: "contents" }}>
          {renderLink({
            href: item.href,
            className: "ui-suite-switcher__item",
            role: "menuitem",
            children: inner,
          })}
        </span>
      );
    }

    return (
      <a
        className="ui-suite-switcher__item"
        href={item.href}
        key={item.id}
        onClick={
          item.onSelect
            ? (event) => {
                event.preventDefault();
                item.onSelect?.();
              }
            : undefined
        }
        role="menuitem"
      >
        {inner}
      </a>
    );
  };

  return (
    <MenuPopover
      aria-label={ariaLabel}
      closeOnContentClick
      content={(
        <div className="ui-suite-switcher">
          <div className="ui-suite-switcher__current-label">{currentLabel}</div>
          <div className="ui-suite-switcher__products">
            {products.map((product) => (
              <div className="ui-suite-switcher__product-group" key={product.id}>
                {renderActionItem(product)}
                {product.subItems && product.subItems.length > 0 ? (
                  <div className="ui-suite-switcher__subitems">
                    {product.subItems.map((sub) => renderActionItem(sub))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
          {destinations.length > 0 ? <div className="ui-suite-switcher__destinations">
            {destinations.map((destination) => renderActionItem(destination))}
          </div> : null}
        </div>
      )}
      placement={placement}
    >
      {trigger}
    </MenuPopover>
  );
}

function SuiteItemContent({
  description,
  icon,
  label,
}: Pick<SuiteSwitcherProduct, "description" | "icon" | "label">) {
  return <>
    {icon ? <span aria-hidden="true" className="ui-suite-switcher__icon">{icon}</span> : null}
    <span className="ui-suite-switcher__copy"><strong>{label}</strong>{description ? <small>{description}</small> : null}</span>
  </>;
}
