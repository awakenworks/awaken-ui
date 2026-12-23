import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "./app-shell.js";
import { SuiteHeaderBar } from "./suite-header-bar.js";

function stubMatchMedia(matches: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

describe("AppShell", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders header, desktop sidebar, main content, and trailing aside with collapse and density states", () => {
    stubMatchMedia(false);
    render(
      <AppShell
        data-testid="shell"
        collapsed
        density="compact"
        header={<SuiteHeaderBar brand={<span>Brand</span>} />}
        sidebar={<nav>Nav Links</nav>}
        sidebarFooter={<button type="button">Collapse</button>}
        aside={<div>Inspector</div>}
      >
        <h1>Workspace</h1>
      </AppShell>,
    );

    expect(screen.getByTestId("shell")).toHaveAttribute("data-collapsed", "true");
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Sidebar navigation" })).toHaveTextContent("Nav Links");
    expect(screen.getByRole("main")).toHaveTextContent("Workspace");
    expect(screen.getByRole("complementary", { name: "Supplemental panel" })).toHaveTextContent("Inspector");
  });

  it("hides desktop sidebar in immersive mode and switches to Drawer on mobile viewports", () => {
    stubMatchMedia(true);
    const onOpenChange = vi.fn();
    render(
      <AppShell
        sidebar={<nav>Mobile Nav</nav>}
        mobileSidebarOpen
        onMobileSidebarOpenChange={onOpenChange}
        labels={{ mobileNavTitle: "Menu", mobileNavCloseLabel: "Close menu" }}
      >
        <p>Main Body</p>
      </AppShell>,
    );

    expect(screen.queryByRole("complementary", { name: "Sidebar navigation" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Menu" })).toHaveTextContent("Mobile Nav");
    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
