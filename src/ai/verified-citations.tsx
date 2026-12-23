import type { HTMLAttributes, ReactNode } from "react";
import { Badge } from "../core/data/badge.js";
import { AlertTriangle, ExternalLink, ShieldCheck } from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import type {} from "./ui-labels.js";
import {
  useVerifiedCitations,
  type CitationPattern,
  type VerifiedCitationItem,
} from "../headless/verified-citations.js";

export type { CitationPattern, VerifiedCitationItem } from "../headless/verified-citations.js";

export type VerifiedCitationLabels = {
  readonly regionLabel?: string;
  readonly verifiedLabel?: string;
  readonly unverifiedLabel?: string;
};

export type VerifiedCitationLinkProps = {
  readonly href: string;
  readonly className: string;
  readonly item: VerifiedCitationItem;
  readonly children: ReactNode;
};

export type VerifiedCitationBarProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  readonly items?: readonly VerifiedCitationItem[];
  readonly text?: string;
  readonly verifiedTokens?: ReadonlySet<string>;
  readonly patterns?: readonly CitationPattern[];
  readonly labels?: VerifiedCitationLabels;
  /** Optional custom link renderer (e.g. React Router `<Link>`). Defaults to native `<a>`. */
  readonly renderLink?: (props: VerifiedCitationLinkProps) => ReactNode;
};

/**
 * Hallucination-proof citation verification strip built on `useVerifiedCitations`.
 * Verified references render as clickable capsules; unverified references render
 * as explicit warning chips with zero links.
 */
export function VerifiedCitationBar({
  items,
  text,
  verifiedTokens,
  patterns,
  labels,
  renderLink,
  className,
  ...props
}: VerifiedCitationBarProps) {
  const uiLabels = useUiLabels();
  const vcLabels = uiLabels.verifiedCitation;
  const { citations } = useVerifiedCitations({ items, text, verifiedTokens, patterns });
  if (!citations.length) return null;

  const regionLabel = labels?.regionLabel ?? vcLabels?.regionLabel ?? "Referenced records";
  const verifiedLabel = labels?.verifiedLabel ?? vcLabels?.verifiedLabel ?? "Verified reference";
  const unverifiedLabel = labels?.unverifiedLabel ?? vcLabels?.unverifiedLabel ?? "Unverified reference";

  return (
    <div
      {...props}
      role="region"
      aria-label={regionLabel}
      className={cx("ui-verified-citations", className)}
    >
      {citations.map((item) => {
        if (!item.verified) {
          return (
            <span
              key={item.id}
              className="ui-verified-citation ui-verified-citation--unverified"
              title={unverifiedLabel}
            >
              <AlertTriangle aria-hidden="true" />
              <code>{item.label}</code>
              <small>{unverifiedLabel}</small>
            </span>
          );
        }
        if (item.href) {
          const linkClass = "ui-verified-citation ui-verified-citation--ok";
          const children = (
            <>
              <ShieldCheck aria-hidden="true" />
              <span>{item.label}</span>
              <ExternalLink aria-hidden="true" />
            </>
          );
          return renderLink ? (
            <span key={item.id}>{renderLink({ href: item.href, className: linkClass, item, children })}</span>
          ) : (
            <a key={item.id} className={linkClass} href={item.href}>
              {children}
            </a>
          );
        }
        return (
          <Badge key={item.id} tone="success">
            <ShieldCheck aria-hidden="true" /> {item.label} · {verifiedLabel}
          </Badge>
        );
      })}
    </div>
  );
}
