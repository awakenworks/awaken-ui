import type { ReactNode } from "react";
import { cx } from "../../internal/cx.js";

export type SectionHeaderProps = {
  readonly eyebrow?: ReactNode;
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly badges?: ReactNode;
  readonly icon?: ReactNode;
  readonly count?: ReactNode;
  readonly actions?: ReactNode;
  readonly footer?: ReactNode;
  readonly as?: "h1" | "h2" | "h3" | "h4";
  readonly className?: string;
};

export function SectionHeader({
  eyebrow,
  title,
  description,
  badges,
  icon,
  count,
  actions,
  footer,
  as: Heading = "h2",
  className,
}: SectionHeaderProps) {
  const hasRichHeader = eyebrow != null || description != null || badges != null || footer != null;
  if (!hasRichHeader) {
    return (
      <div className={cx("ui-section-head", className)}>
        <Heading className="ui-section-head__title">
          {icon ? <span className="ui-section-head__icon">{icon}</span> : null}
          <span>{title}</span>
          {count == null ? null : <span className="ui-section-head__count">{count}</span>}
        </Heading>
        {actions ? <div className="ui-section-head__actions">{actions}</div> : null}
      </div>
    );
  }
  return (
    <div className={cx("ui-section-head", "ui-section-head--rich", className)}>
      <div className="ui-section-head__top">
        <div className="ui-section-head__lead">
          {eyebrow ? <div className="ui-section-head__eyebrow">{eyebrow}</div> : null}
          <div className="ui-section-head__title-row">
            <Heading className="ui-section-head__title">
              {icon ? <span className="ui-section-head__icon">{icon}</span> : null}
              <span>{title}</span>
              {count == null ? null : <span className="ui-section-head__count">{count}</span>}
            </Heading>
            {badges ? <div className="ui-section-head__badges">{badges}</div> : null}
          </div>
          {description ? <div className="ui-section-head__description">{description}</div> : null}
        </div>
        {actions ? <div className="ui-section-head__actions">{actions}</div> : null}
      </div>
      {footer ? <div className="ui-section-head__footer">{footer}</div> : null}
    </div>
  );
}
