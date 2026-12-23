import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SuiteHeaderBar } from "./suite-header-bar.js";
import { SuiteSwitcher } from "./suite-switcher.js";

describe("SuiteSwitcher", () => {
  it("renders one current product, nested product subItems, and consumer-authorized destinations", async () => {
    // Causal contract: caller projection -> exact menu rows; a current product
    // has no navigation authority, while every supplied target keeps its exact
    // server-owned href. Omitted destinations cannot appear by inference.
    render(<SuiteSwitcher
      aria-label="Awaken products"
      currentLabel="Current product and Workspace"
      destinations={[
        { id: "all", label: "All products", href: "https://cloud.test/products" },
        { id: "usage", label: "Usage & Billing", href: "https://cloud.test/usage-billing" },
      ]}
      products={[
        { id: "agents", label: "Awaken Agents", description: "Agent Workspace", isCurrent: true },
        {
          id: "flow",
          label: "Awaken Workforce",
          description: "Workforce",
          href: "https://cloud.test/entry?product=flow",
          subItems: [
            { id: "flow-objects", label: "Business Data & Actions", href: "https://cloud.test/entry?product=flow&destination=objects" },
          ],
        },
      ]}
      trigger={<button type="button">Awaken Agents</button>}
    />);
    fireEvent.click(screen.getByRole("button", { name: "Awaken Agents" }));
    await waitFor(() => expect(screen.getByText("Current product and Workspace")).toBeVisible());
    const current = screen.getByRole("menuitem", { name: /Awaken Agents/ });
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current).toHaveAttribute("aria-disabled", "true");
    expect(current).not.toHaveAttribute("href");
    expect(screen.getByRole("menuitem", { name: /Awaken Workforce/ })).toHaveAttribute("href", "https://cloud.test/entry?product=flow");
    expect(screen.getByRole("menuitem", { name: "Business Data & Actions" })).toHaveAttribute("href", "https://cloud.test/entry?product=flow&destination=objects");
    expect(screen.getByRole("menuitem", { name: "Usage & Billing" })).toHaveAttribute("href", "https://cloud.test/usage-billing");
    expect(screen.queryByText("Cloud settings")).not.toBeInTheDocument();
  });

  it("renders SuiteHeaderBar 4-segment layout with sticky header and surface attribute", () => {
    render(
      <SuiteHeaderBar
        surface="admin"
        switcher={<button type="button">Switch</button>}
        brand={<a href="/home">Awaken Cloud</a>}
        context={<span>Acme Corp</span>}
        actions={<button type="button">Account</button>}
      />,
    );
    const header = screen.getByRole("banner");
    expect(header).toHaveClass("ui-suite-header");
    expect(header).toHaveAttribute("data-sticky", "true");
    expect(header).toHaveAttribute("data-surface", "admin");
    expect(screen.getByText("Acme Corp")).toBeVisible();
    expect(screen.getByRole("button", { name: "Account" })).toBeVisible();
  });

  it("inherits keyboard navigation and closes after selecting a destination", async () => {
    // R2: End selects the final authorized destination; activation closes the menu.
    render(<SuiteSwitcher
      aria-label="Products"
      currentLabel="Current"
      destinations={[{ id: "settings", label: "Cloud settings", href: "/settings" }]}
      products={[
        { id: "flow", label: "Flow", isCurrent: true },
        { id: "agents", label: "Agents", href: "/entry?product=awaken" },
      ]}
      trigger={<button type="button">Flow</button>}
    />);
    fireEvent.click(screen.getByRole("button", { name: "Flow" }));
    const menu = screen.getByRole("menu");
    fireEvent.keyDown(menu, { key: "End" });
    expect(screen.getByRole("menuitem", { name: "Cloud settings" })).toHaveFocus();
    fireEvent.click(screen.getByRole("menuitem", { name: "Cloud settings" }));
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
  });
});
