import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StructuredDiff } from "./structured-diff.js";
import { diffStructuredObjects } from "./structured-diff-headless.js";

/**
 * Cause/Effect Decision Table for StructuredDiff:
 * - SD-1: Automatically redacts sensitive keys (apiKey/token/password) so secrets never reach DOM
 * - SD-2: Computes recursive leaf added/removed/changed entries, shows provenance, and filters by path
 * - SD-3: Expands long values via JsonInspector and supports custom per-change actions
 */
describe("StructuredDiff", () => {
  it("SD-1: redacts sensitive keys by default so secret values never enter the DOM", () => {
    const before = { name: "Flow", credentials: { api_key: "sk-old-secret-123" } }; // awaken-allow: secret -- synthetic test sentinel
    const after = { name: "Flow v2", credentials: { api_key: "sk-new-secret-456" } }; // awaken-allow: secret -- synthetic test sentinel

    const changes = diffStructuredObjects(before, after);
    expect(changes.map((c) => c.path)).toEqual(["name"]);

    render(<StructuredDiff before={before} after={after} />);
    expect(screen.getByText("Flow")).toBeInTheDocument();
    expect(screen.getByText("Flow v2")).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("sk-old-secret-123");
    expect(document.body.textContent).not.toContain("sk-new-secret-456");
  });

  it("SD-2 & SD-3: shows provenance badges, filters large diffs, collapses long values, and runs actions", () => {
    const onRevert = vi.fn();
    const longText = "A".repeat(120);
    render(
      <StructuredDiff
        before={{ a: 1, b: "old", c: "keep", d: "remove-me", e: "x", f: "y" }}
        after={{ a: 2, b: longText, c: "keep", e: "x2", f: "y2", g: "added" }}
        filterThreshold={4}
        provenanceByPath={{ a: "human", b: "ai" }}
        labelForPath={(p) => (p === "a" ? "Retry count" : p)}
        renderActions={(c) => (
          <button type="button" onClick={() => onRevert(c.path)}>Revert {c.path}</button>
        )}
      />,
    );

    expect(screen.getByText("Retry count")).toBeInTheDocument();
    expect(screen.getByText("Human edited")).toBeInTheDocument();
    expect(screen.getByText("AI proposed")).toBeInTheDocument();
    expect(screen.getByText("Compare full values")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Revert a" }));
    expect(onRevert).toHaveBeenCalledWith("a");

    const filterInput = screen.getByPlaceholderText("Filter changed fields…");
    fireEvent.change(filterInput, { target: { value: "retry" } });
    expect(filterInput).toHaveValue("retry");
  });

  it("SD-4: renders empty state when unchanged and updates on rerender", () => {
    const { rerender } = render(<StructuredDiff before={{ x: 1 }} after={{ x: 1 }} />);
    expect(screen.getByText("No differences")).toBeInTheDocument();
    rerender(<StructuredDiff before={{ x: 1 }} after={{ x: 2 }} />);
    expect(screen.getByText("Changed")).toBeInTheDocument();
  });
});
