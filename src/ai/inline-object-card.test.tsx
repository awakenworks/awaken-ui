import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { InlineObjectCard, UiLabelsProvider } from "../index.js";

describe("InlineObjectCard", () => {
  it("expands in editing/streaming/error states and auto-collapses to a 1-line receipt on committed", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onDismiss = vi.fn();
    const onOpen = vi.fn();

    const { rerender, container } = render(
      <InlineObjectCard
        status="editing"
        title="Nightly Report Deployment"
        subtitle="Review schedule fields before creating"
        sourceLabel="Tool Draft"
        onSubmit={onSubmit}
        onDismiss={onDismiss}
      >
        <input aria-label="Schedule name" defaultValue="nightly-report" />
      </InlineObjectCard>,
    );

    expect(container.querySelector("[data-expanded='true']")).toBeInTheDocument();
    expect(screen.getByLabelText("Schedule name")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(onSubmit).toHaveBeenCalledOnce();

    rerender(
      <InlineObjectCard
        status="committed"
        title="Nightly Report Deployment"
        receiptSummary="nightly-report"
        onOpen={onOpen}
      >
        <p>Cron: 0 2 * * *</p>
      </InlineObjectCard>,
    );

    expect(container.querySelector("[data-expanded='false']")).toBeInTheDocument();
    expect(screen.queryByText("Cron: 0 2 * * *")).not.toBeInTheDocument();
    expect(screen.getByText("nightly-report")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(onOpen).toHaveBeenCalledOnce();

    await user.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getByText("Cron: 0 2 * * *")).toBeVisible();
  });

  it("renders error notice with retry, sanitizes unsafe openHref, and respects UiLabelsProvider", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    const { rerender } = render(
      <UiLabelsProvider
        labels={{
          inlineObject: {
            retry: "Try again",
            statusError: "Validation failed",
          },
        }}
      >
        <InlineObjectCard
          status="error"
          title="Environment draft"
          error="Name is already taken."
          onRetry={onRetry}
          onSubmit={vi.fn()}
        >
          <p>Fields</p>
        </InlineObjectCard>
      </UiLabelsProvider>,
    );

    expect(screen.getByText("Validation failed")).toBeInTheDocument();
    expect(screen.getByText("Name is already taken.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();

    rerender(
      <InlineObjectCard
        status="committed"
        title="Blocked link"
        openHref="javascript:alert(1)"
      />,
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();

    rerender(
      <InlineObjectCard
        status="committed"
        title="Safe link"
        openHref="/deployments/dep-1"
      />,
    );
    expect(screen.getByRole("link", { name: "Open" })).toHaveAttribute("href", "/deployments/dep-1");
  });
});
