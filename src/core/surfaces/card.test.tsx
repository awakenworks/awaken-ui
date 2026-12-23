import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Cluster, Stack } from "../layout/layout.js";
import { Card, CardBody, CardHeader } from "./card.js";

describe("CardHeader slots and Stack/Cluster spacing props", () => {
  it("renders CardHeader icon, eyebrow, title, subtitle, and trailing actions slots", () => {
    render(
      <Card>
        <CardHeader
          icon={<span data-testid="card-icon">★</span>}
          eyebrow="Governance"
          title="Policy ledger"
          subtitle="Active access rules"
          actions={<button type="button">New rule</button>}
        />
        <CardBody>
          <Stack gap="sm" align="stretch" data-testid="stack">
            <Cluster gap="xs" justify="between" nowrap data-testid="cluster">
              <span>Left</span>
              <span>Right</span>
            </Cluster>
          </Stack>
        </CardBody>
      </Card>,
    );

    expect(screen.getByTestId("card-icon")).toBeVisible();
    expect(screen.getByText("Governance")).toBeVisible();
    expect(screen.getByText("Policy ledger")).toBeVisible();
    expect(screen.getByText("Active access rules")).toBeVisible();
    expect(screen.getByRole("button", { name: "New rule" })).toBeVisible();
    expect(screen.getByTestId("stack")).toHaveAttribute("data-gap", "sm");
    expect(screen.getByTestId("stack")).toHaveAttribute("data-align", "stretch");
    expect(screen.getByTestId("cluster")).toHaveAttribute("data-gap", "xs");
    expect(screen.getByTestId("cluster")).toHaveAttribute("data-justify", "between");
    expect(screen.getByTestId("cluster")).toHaveAttribute("data-nowrap", "true");
  });
});
