import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "../primitives/button.js";
import { StickyActionBar } from "./sticky-action-bar.js";

/**
 * Cause/Effect Decision Table for StickyActionBar:
 * - SA-1: Renders status slot and actions with default sticky + elevated attributes
 * - SA-2: Supports fixed placement, non-elevated flat bar, and accessible region landmark
 */
describe("StickyActionBar", () => {
  it("SA-1: renders status summary and actions with sticky defaults", () => {
    render(
      <StickyActionBar status={<span>2 unsaved fields</span>} ariaLabel="Form actions">
        <Button type="button" variant="ghost">Reset</Button>
        <Button type="button" variant="primary">Approve</Button>
      </StickyActionBar>,
    );

    const region = screen.getByRole("region", { name: "Form actions" });
    expect(region).toHaveAttribute("data-placement", "sticky");
    expect(region).toHaveAttribute("data-elevated", "true");
    expect(screen.getByText("2 unsaved fields")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
  });

  it("SA-2: supports fixed placement and non-elevated styling", () => {
    render(
      <StickyActionBar placement="fixed" elevated={false} ariaLabel="Review actions">
        <Button type="button" variant="primary">Confirm</Button>
      </StickyActionBar>,
    );

    const region = screen.getByRole("region", { name: "Review actions" });
    expect(region).toHaveAttribute("data-placement", "fixed");
    expect(region).toHaveAttribute("data-elevated", "false");
  });
});
