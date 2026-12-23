import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "../../internal/cx.js";

export type CardProps = HTMLAttributes<HTMLElement> & {
  readonly ref?: Ref<HTMLElement> | undefined;
};

export type CardSectionProps = HTMLAttributes<HTMLDivElement> & {
  readonly ref?: Ref<HTMLDivElement> | undefined;
};

export type CardHeaderHeadingTag = "div" | "h2" | "h3" | "h4";

export type CardHeaderProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  readonly ref?: Ref<HTMLDivElement> | undefined;
  /** Optional leading icon/mark slot rendered beside the title stack. */
  readonly icon?: ReactNode | undefined;
  /** Optional compact eyebrow label rendered above `title`. */
  readonly eyebrow?: ReactNode | undefined;
  /** Optional structured title slot; composes cleanly with `subtitle` and `actions`. */
  readonly title?: ReactNode | undefined;
  /** Semantic element used for the structured `title` slot (defaults to `"div"`). */
  readonly headingAs?: CardHeaderHeadingTag | undefined;
  /** Optional muted secondary line rendered beneath `title`. */
  readonly subtitle?: ReactNode | undefined;
  /** Optional trailing controls aligned to the end edge of the header. */
  readonly actions?: ReactNode | undefined;
};

/**
 * Canonical bordered surface container (`<section>`).
 * Prefer `Card` + `CardHeader` / `CardBody` / `CardFooter` over deprecated `Panel`.
 */
export function Card({ className, ref, ...props }: CardProps) {
  return <section {...props} ref={ref} className={cx("ui-card", className)} />;
}

export function CardHeader({
  className,
  ref,
  icon,
  eyebrow,
  title,
  headingAs = "div",
  subtitle,
  actions,
  children,
  ...props
}: CardHeaderProps) {
  const hasSlots =
    icon !== undefined
    || eyebrow !== undefined
    || title !== undefined
    || subtitle !== undefined
    || actions !== undefined;
  const TitleTag = headingAs;
  return (
    <div {...props} ref={ref} className={cx("ui-card__header", className)}>
      {hasSlots ? (
        <>
          <div className="ui-card__header-main">
            {icon !== undefined ? <span className="ui-card__header-icon">{icon}</span> : null}
            <div className="ui-card__header-lead">
              {eyebrow !== undefined ? <div className="ui-card__eyebrow">{eyebrow}</div> : null}
              {title !== undefined ? <TitleTag className="ui-card__title">{title}</TitleTag> : null}
              {subtitle !== undefined ? <div className="ui-card__subtitle">{subtitle}</div> : null}
              {children}
            </div>
          </div>
          {actions !== undefined ? <div className="ui-card__actions">{actions}</div> : null}
        </>
      ) : (
        children
      )}
    </div>
  );
}

export function CardBody({ className, ref, ...props }: CardSectionProps) {
  return <div {...props} ref={ref} className={cx("ui-card__body", className)} />;
}

export function CardFooter({ className, ref, ...props }: CardSectionProps) {
  return <div {...props} ref={ref} className={cx("ui-card__footer", className)} />;
}
