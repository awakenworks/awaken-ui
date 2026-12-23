import { useMemo } from "react";
import {
  collectCitationTokens,
  sanitizeCitationHref,
  verifyCitationsInText,
  type CitationPattern,
  type VerifiedCitationItem,
} from "../pure/verified-citations.js";

export {
  collectCitationTokens,
  sanitizeCitationHref,
  verifyCitationsInText,
  type CitationPattern,
  type VerifiedCitationItem,
};

/**
 * Headless hook returning verified and unverified citation partitions.
 */
export function useVerifiedCitations(input: {
  readonly items?: readonly VerifiedCitationItem[] | undefined;
  readonly text?: string | undefined;
  readonly verifiedTokens?: ReadonlySet<string> | undefined;
  readonly patterns?: readonly CitationPattern[] | undefined;
}) {
  const resolved = useMemo<readonly VerifiedCitationItem[]>(() => {
    if (input.items) {
      // Never allow an unverified citation or unsafe URL protocol to carry an active link.
      return input.items.map((item) =>
        item.verified
          ? { ...item, href: sanitizeCitationHref(item.href) }
          : { ...item, href: undefined },
      );
    }
    if (!input.text || !input.verifiedTokens || !input.patterns?.length) {
      return [];
    }
    return verifyCitationsInText(input.text, input.verifiedTokens, input.patterns);
  }, [input.items, input.patterns, input.text, input.verifiedTokens]);

  const verifiedCount = useMemo(
    () => resolved.filter((item) => item.verified).length,
    [resolved],
  );
  const unverifiedCount = resolved.length - verifiedCount;

  return {
    citations: resolved,
    verifiedCount,
    unverifiedCount,
    hasUnverified: unverifiedCount > 0,
  };
}
