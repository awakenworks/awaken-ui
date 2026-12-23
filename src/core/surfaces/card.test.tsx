import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DataTable, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "../data/table.js";
import { Cluster, Stack } from "../layout/layout.js";
import { Card, CardBody, CardHeader } from "./card.js";

describe("CardHeader slots, DataTable scroll region, and Stack/Cluster spacing props", () => {
  it("renders CardHeader icon, eyebrow, title with headingAs, subtitle, and trailing actions slots", () => {
    render(
      <Card>
        <CardHeader
          icon={<span data-testid="card-icon">★</span>}
          eyebrow="Governance"
          title="Policy ledger"
          headingAs="h2"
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
    expect(screen.getByRole("heading", { level: 2, name: "Policy ledger" })).toBeVisible();
    expect(screen.getByText("Active access rules")).toBeVisible();
    expect(screen.getByRole("button", { name: "New rule" })).toBeVisible();
    expect(screen.getByTestId("stack")).toHaveAttribute("data-gap", "sm");
    expect(screen.getByTestId("stack")).toHaveAttribute("data-align", "stretch");
    expect(screen.getByTestId("cluster")).toHaveAttribute("data-gap", "xs");
    expect(screen.getByTestId("cluster")).toHaveAttribute("data-justify", "between");
    expect(screen.getByTestId("cluster")).toHaveAttribute("data-nowrap", "true");
  });

  it("wraps DataTable in an accessible compact scroll region when scrollLabel is set", () => {
    render(
      <DataTable layout="auto" compact scrollLabel="Invoices scroll area" aria-label="Invoices">
        <TableHead>
          <TableRow>
            <TableHeaderCell>ID</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>INV-1</TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
    );

    const region = screen.getByRole("region", { name: "Invoices scroll area" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveAttribute("data-density", "compact");
    expect(screen.getByRole("table", { name: "Invoices" })).toBeVisible();
  });
});
