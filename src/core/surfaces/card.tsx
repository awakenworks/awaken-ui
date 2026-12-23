import type { HTMLAttributes, Ref } from "react";
import { cx } from "../../internal/cx.js";

export type CardProps = HTMLAttributes<HTMLElement> & {
  readonly ref?: Ref<HTMLElement> | undefined;
};

export type CardSectionProps = HTMLAttributes<HTMLDivElement> & {
  readonly ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Canonical bordered surface container (`<section>`).
 * Prefer `Card` + `CardHeader` / `CardBody` / `CardFooter` over deprecated `Panel`.
 */
export function Card({ className, ref, ...props }: CardProps) {
  return <section {...props} ref={ref} className={cx("ui-card", className)} />;
}

export function CardHeader({ className, ref, ...props }: CardSectionProps) {
  return <div {...props} ref={ref} className={cx("ui-card__header", className)} />;
}

export function CardBody({ className, ref, ...props }: CardSectionProps) {
  return <div {...props} ref={ref} className={cx("ui-card__body", className)} />;
}

export function CardFooter({ className, ref, ...props }: CardSectionProps) {
  return <div {...props} ref={ref} className={cx("ui-card__footer", className)} />;
}
