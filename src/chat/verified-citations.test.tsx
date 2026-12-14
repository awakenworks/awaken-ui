import { render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  collectCitationTokens,
  sanitizeCitationHref,
  useVerifiedCitations,
  VerifiedCitationBar,
  verifyCitationsInText,
  type CitationPattern,
} from "../index.js";

const PATTERNS: readonly CitationPattern[] = [
  {
    kind: "resource",
    pattern: /\bawf:[a-z]+\/[a-z0-9-]+\b/g,
    resolveHref: (id) => `/resources/${encodeURIComponent(id)}`,
  },
  {
    kind: "issue",
    pattern: /(?:^|\s)#(\d+)\b/g,
    extractId: (m) => `#${m[1]}`,
    resolveHref: (_id, m) => `/issues/${m[1]}`,
  },
];

/**
 * Cause/Effect Decision Table for VerifiedCitationBar:
 * - VC-1: Empty / unmatched text -> renders null (no empty landmark)
 * - VC-2: collectCitationTokens traverses nested arrays/objects/ints & extraPatterns safely
 * - VC-3: Verified citation with href -> renders <a> or custom renderLink
 * - VC-4: Verified citation without href -> renders success Badge with verifiedLabel
 * - VC-5: Unverified citation (extracted or caller-supplied) -> strips href, zero links
 * - VC-6: Deduplicates repeated references & computes verified/unverified counts accurately
 */
describe("VerifiedCitationBar + headless citation verifier", () => {
  it("VC-1: renders nothing when there are no citations", () => {
    const { container } = render(
      <VerifiedCitationBar
        text="Plain answer with no entity references."
        verifiedTokens={new Set()}
        patterns={PATTERNS}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("VC-2 & VC-6: extracts nested tokens, deduplicates repeated mentions, and reports counts", () => {
    const tokens = collectCitationTokens(
      [
        { nested: [{ handle: "awf:invoice/inv-1" }, null, undefined], issue: { number: 12 } },
        "Text containing wu_abc123",
      ],
      [/\bwu_[a-z0-9]+\b/],
    );
    expect(tokens.has("awf:invoice/inv-1")).toBe(true);
    expect(tokens.has("#12")).toBe(true);
    expect(tokens.has("wu_abc123")).toBe(true);

    const { result } = renderHook(() =>
      useVerifiedCitations({
        text: "Saw #12 twice (#12) and fake #999.",
        verifiedTokens: tokens,
        patterns: PATTERNS,
      }),
    );
    expect(result.current.citations).toHaveLength(2);
    expect(result.current.verifiedCount).toBe(1);
    expect(result.current.unverifiedCount).toBe(1);
    expect(result.current.hasUnverified).toBe(true);
  });

  it("VC-3, VC-4 & VC-5: links verified citations, badges linkless verified items, and blocks unverified links", () => {
    const tokens = collectCitationTokens([
      { handle: "awf:invoice/inv-1", issue: { number: 12 } },
    ]);
    const verified = verifyCitationsInText(
      "Verified awf:invoice/inv-1 and #12; hallucinated #999.",
      tokens,
      PATTERNS,
    );
    expect(verified).toHaveLength(3);

    render(
      <VerifiedCitationBar
        items={[
          { id: "ok-link", label: "awf:invoice/inv-1", verified: true, href: "/resources/inv-1" },
          { id: "ok-badge", label: "#12", verified: true },
          { id: "bad", label: "#404", verified: false, href: "/spoofed" },
        ]}
        labels={{
          regionLabel: "提及的记录",
          verifiedLabel: "已核实",
          unverifiedLabel: "未核实引用",
        }}
        renderLink={({ href, className, children }) => (
          <a data-custom-link="true" className={className} href={href}>{children}</a>
        )}
      />,
    );

    expect(screen.getByRole("region", { name: "提及的记录" })).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /awf:invoice\/inv-1/ });
    expect(link).toHaveAttribute("data-custom-link", "true");
    expect(link).toHaveAttribute("href", "/resources/inv-1");
    expect(screen.getByText(/#12 · 已核实/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /#404/ })).not.toBeInTheDocument();
    expect(screen.getByText("未核实引用")).toBeInTheDocument();
  });

  it("VC-7 (Security & Edge Cases): blocks unsafe URL protocols, handles non-global/zero-width regexes and maxDepth", () => {
    expect(sanitizeCitationHref("/w/1/issues/2")).toBe("/w/1/issues/2");
    expect(sanitizeCitationHref("https://example.com/a")).toBe("https://example.com/a");
    expect(sanitizeCitationHref("#section-1")).toBe("#section-1");
    expect(sanitizeCitationHref("?tab=runs")).toBe("?tab=runs");
    expect(sanitizeCitationHref("javascript:alert(1)")).toBeUndefined();
    expect(sanitizeCitationHref("DATA:text/html,<script>1</script>")).toBeUndefined();
    expect(sanitizeCitationHref("//evil.example/phish")).toBeUndefined();
    expect(sanitizeCitationHref("   ")).toBeUndefined();

    // Even verified citations cannot emit javascript: links
    render(
      <VerifiedCitationBar
        items={[{ id: "xss", label: "#1", verified: true, href: "javascript:alert(1)" }]}
      />,
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText(/#1 · Verified reference/)).toBeInTheDocument();

    // Non-global pattern + custom formatLabel + maxDepth cutoff
    const deep = { a: { b: { c: { d: "too-deep" } } } };
    expect(collectCitationTokens([deep], [], 2).has("too-deep")).toBe(false);
    const items = verifyCitationsInText(
      "Ref DOC-42",
      new Set(["DOC-42"]),
      [
        {
          kind: "doc",
          pattern: /DOC-\d+/,
          formatLabel: (id) => `Document ${id}`,
          resolveHref: () => "javascript:void(0)",
        },
        { kind: "zero", pattern: /^/g },
      ],
    );
    expect(items).toEqual([
      { id: "DOC-42", label: "Document DOC-42", verified: true, href: undefined, kind: "doc" },
    ]);
  });
});
