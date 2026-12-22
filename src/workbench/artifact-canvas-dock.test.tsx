import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ArtifactCanvasDock, Button, UiLabelsProvider } from "../index.js";

describe("ArtifactCanvasDock", () => {
  it("renders title, subtitle, revision, dirty badge, header actions, full-page action, and close button", async () => {
    const user = userEvent.setup();
    const onOpenFullPage = vi.fn();
    const onClose = vi.fn();

    const { rerender } = render(
      <ArtifactCanvasDock
        open={false}
        title="Agent draft"
        onClose={onClose}
      >
        <p>Hidden editor</p>
      </ArtifactCanvasDock>,
    );
    expect(screen.queryByText("Hidden editor")).not.toBeInTheDocument();

    rerender(
      <ArtifactCanvasDock
        open
        title="Triage Agent"
        subtitle="Draft configuration synced from Copilot"
        revision="rev 3"
        dirty
        headerActions={<Button size="sm" variant="primary">Save</Button>}
        footer={<span>Ready to publish</span>}
        onOpenFullPage={onOpenFullPage}
        onClose={onClose}
      >
        <p>Canvas editor body</p>
      </ArtifactCanvasDock>,
    );

    expect(screen.getByRole("region", { name: "Triage Agent" })).toHaveAttribute("data-dirty", "true");
    expect(screen.getByText("Draft configuration synced from Copilot")).toBeVisible();
    expect(screen.getByText("rev 3")).toBeVisible();
    expect(screen.getByText("Unsaved changes")).toBeVisible();
    expect(screen.getByRole("button", { name: "Save" })).toBeVisible();
    expect(screen.getByText("Canvas editor body")).toBeVisible();
    expect(screen.getByText("Ready to publish")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Open full page" }));
    expect(onOpenFullPage).toHaveBeenCalledOnce();

    await user.click(screen.getByRole("button", { name: "Close canvas" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("supports safe fullPageHref links and UiLabelsProvider overrides", () => {
    const { rerender } = render(
      <UiLabelsProvider
        labels={{
          artifactCanvas: {
            dirtyBadge: "Modified",
            openFullPage: "Expand editor",
            close: "Hide dock",
          },
        }}
      >
        <ArtifactCanvasDock
          title="Skill bundle"
          dirty
          fullPageHref="/skills/sk-1"
          onClose={vi.fn()}
        >
          <p>Files</p>
        </ArtifactCanvasDock>
      </UiLabelsProvider>,
    );

    expect(screen.getByText("Modified")).toBeVisible();
    expect(screen.getByRole("link", { name: "Expand editor" })).toHaveAttribute("href", "/skills/sk-1");
    expect(screen.getByRole("button", { name: "Hide dock" })).toBeVisible();

    rerender(
      <ArtifactCanvasDock title="Unsafe" fullPageHref="javascript:void(0)">
        <p>Body</p>
      </ArtifactCanvasDock>,
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
