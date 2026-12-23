import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AlertDialog } from "../overlays/alert-dialog.js";
import { SecretField } from "../forms/secret-field.js";
import { SectionHeader } from "../surfaces/section-header.js";
import { DiffView, computeLineDiff, parseUnifiedDiff } from "./diff-view.js";

describe("DiffView & shared slot upgrades", () => {
  it("parses unified diffs and supports adding inline annotations", () => {
    const onAdd = vi.fn();
    const diff = [
      "diff --git a/a.ts b/a.ts",
      "@@ -1,2 +1,2 @@",
      "-const a = 1;",
      "+const a = 2;",
    ].join("\n");

    const parsed = parseUnifiedDiff(diff);
    expect(parsed.added).toBe(1);
    expect(parsed.removed).toBe(1);

    render(
      <DiffView
        title="a.ts"
        unifiedDiff={diff}
        annotations={[{ id: "c1", lineNo: 4, author: "Reviewer", body: "Check bounds" }]}
        onAddAnnotation={onAdd}
        labels={{
          copy: "Copy",
          copied: "Copied",
          addAnnotationAriaLabel: "Add note",
          annotationPlaceholder: "Write comment",
          submitAnnotation: "Save",
          cancelAnnotation: "Cancel",
        }}
      />,
    );

    expect(screen.getByText("+1")).toBeInTheDocument();
    expect(screen.getByText("-1")).toBeInTheDocument();
    expect(screen.getByText("Check bounds")).toBeInTheDocument();

    const addButtons = screen.getAllByRole("button", { name: "Add note" });
    fireEvent.click(addButtons[1]!);
    fireEvent.change(screen.getByPlaceholderText("Write comment"), { target: { value: "Use const" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onAdd).toHaveBeenCalledWith(4, "+const a = 2;", "Use const");
  });

  it("computes before/after LCS line diffs and displays unchanged state", () => {
    const unchanged = computeLineDiff("hello\nworld", "hello\nworld");
    expect(unchanged.added).toBe(0);
    expect(unchanged.removed).toBe(0);

    const { rerender } = render(
      <DiffView
        beforeText="hello\nworld"
        afterText="hello\nworld"
        beforeLabel="v1"
        afterLabel="v2"
        labels={{ unchanged: "No changes" }}
      />,
    );
    expect(screen.getByText("No changes")).toBeInTheDocument();

    rerender(
      <DiffView
        beforeText="alpha\nbeta"
        afterText="alpha\ngamma"
        beforeLabel="v1"
        afterLabel="v2"
      />,
    );
    expect(screen.getByText("+1")).toBeInTheDocument();
    expect(screen.getByText("-1")).toBeInTheDocument();
  });

  it("renders AlertDialog custom children and forwards test attributes", () => {
    const onConfirm = vi.fn();
    render(
      <AlertDialog
        open
        onOpenChange={() => {}}
        title="Confirm merge"
        description="Merge changes"
        confirmLabel="Merge"
        cancelLabel="Cancel"
        onConfirm={onConfirm}
        panelProps={{ "data-testid": "custom-alert" } as Record<string, string>}
        confirmButtonProps={{ "data-testid": "custom-confirm" } as Record<string, string>}
      >
        <div data-testid="custom-diff-table">Before vs After</div>
      </AlertDialog>,
    );
    expect(screen.getByTestId("custom-alert")).toBeInTheDocument();
    expect(screen.getByTestId("custom-diff-table")).toHaveTextContent("Before vs After");
    fireEvent.click(screen.getByTestId("custom-confirm"));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("supports SectionHeader rich page slots and SecretField disabled/inputProps", () => {
    render(
      <>
        <SectionHeader
          as="h1"
          eyebrow="Project"
          title="Requirements"
          description="Manage items"
          badges={<span>Blocking</span>}
          footer={<div>Next step</div>}
        />
        <SecretField
          label="API Token"
          hasStored={false}
          disabled
          inputProps={{ "data-testid": "token-input" } as Record<string, string>}
          onChange={() => {}}
          labels={{ keep: "Keep", replace: "Replace", clear: "Clear", placeholder: "Enter", kept: "Kept", cleared: "Cleared" }}
        />
      </>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Requirements" })).toBeInTheDocument();
    expect(screen.getByText("Project")).toBeInTheDocument();
    expect(screen.getByText("Next step")).toBeInTheDocument();
    expect(screen.getByTestId("token-input")).toBeDisabled();
  });
});
