import { useMemo } from "react";

export type VerifiedCitationItem = {
  readonly id: string;
  readonly label: string;
  readonly verified: boolean;
  readonly href?: string | undefined;
  readonly kind?: string | undefined;
};

export type CitationPattern = {
  readonly kind: string;
  readonly pattern: RegExp;
  /** Extract the canonical token/id from a regex match (defaults to `match[0]`). */
  readonly extractId?: (match: RegExpExecArray) => string;
  /** Optional display label formatter (defaults to extracted id). */
  readonly formatLabel?: (id: string, match: RegExpExecArray) => string;
  /** Resolve a deep-link href ONLY when the citation is verified. */
  readonly resolveHref?: (id: string, match: RegExpExecArray) => string | undefined;
};

/**
 * Recursively collects every non-empty string and integer token present in real
 * tool/read payloads so model citations can be verified deterministically.
 */
export function collectCitationTokens(
  sources: readonly unknown[],
  extraPatterns: readonly RegExp[] = [],
  maxDepth = 6,
): Set<string> {
  const tokens = new Set<string>();
  const visit = (value: unknown, depth: number) => {
    if (depth > maxDepth || value === null || value === undefined) return;
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed) tokens.add(trimmed);
      for (const regex of extraPatterns) {
        const clone = new RegExp(regex.source, regex.flags.includes("g") ? regex.flags : `${regex.flags}g`);
        for (const match of value.matchAll(clone)) {
          if (match[0]) tokens.add(match[0]);
        }
      }
      return;
    }
    if (typeof value === "number" && Number.isInteger(value)) {
      tokens.add(String(value));
      tokens.add(`#${value}`);
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) visit(item, depth + 1);
      return;
    }
    if (typeof value === "object") {
      for (const entry of Object.values(value as Record<string, unknown>)) {
        visit(entry, depth + 1);
      }
    }
  };
  for (const source of sources) visit(source, 0);
  return tokens;
}

/** Allow only relative paths or http(s) URLs; blocks javascript:/data:/vbscript: links. */
export function sanitizeCitationHref(href: string | undefined): string | undefined {
  if (!href) return undefined;
  const trimmed = href.trim();
  if (!trimmed) return undefined;
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return undefined;
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (trimmed.startsWith("#") || trimmed.startsWith("?")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") return trimmed;
  } catch {
    return undefined;
  }
  return undefined;
}

/**
 * Pure headless citation extractor and verifier:
 * Matches candidate entity references in assistant text, checks each against
 * `verifiedTokens`, and strips links from unverified references.
 */
export function verifyCitationsInText(
  text: string,
  verifiedTokens: ReadonlySet<string>,
  patterns: readonly CitationPattern[],
): readonly VerifiedCitationItem[] {
  const seen = new Set<string>();
  const items: VerifiedCitationItem[] = [];

  for (const spec of patterns) {
    const flags = spec.pattern.flags.includes("g")
      ? spec.pattern.flags
      : `${spec.pattern.flags}g`;
    const regex = new RegExp(spec.pattern.source, flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const id = (spec.extractId ? spec.extractId(match) : match[0]).trim();
      if (!id || seen.has(id)) {
        if (match[0].length === 0) regex.lastIndex += 1;
        continue;
      }
      seen.add(id);
      const verified = verifiedTokens.has(id);
      const label = spec.formatLabel ? spec.formatLabel(id, match) : id;
      const href = verified ? sanitizeCitationHref(spec.resolveHref?.(id, match)) : undefined;
      items.push({ id, label, verified, href, kind: spec.kind });
    }
  }

  return items;
}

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
