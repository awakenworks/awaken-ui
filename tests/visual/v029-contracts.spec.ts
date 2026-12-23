import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const mode of ["light", "dark"] as const) {
  test(`Catalog Wave 2-3 primitives pass real-browser interactions, density, and Axe (${mode})`, async ({
    page,
  }) => {
    await page.goto(`/catalog?theme=${mode}`);
    await expect(page.locator('[data-catalog-ready="true"]')).toBeVisible();

    // 1. DropdownMenu opens and toggles checkbox item
    await page.getByRole("button", { name: "Open menu" }).click();
    const pinned = page.getByRole("menuitemcheckbox", { name: "Pinned" });
    await expect(pinned).toBeVisible();
    await pinned.click();
    await expect(pinned).toHaveAttribute("aria-checked", "false");
    await page.keyboard.press("Escape");

    // 2. TreeView expands/collapses and selects
    const agentsNode = page.getByRole("treeitem", { name: "Agents" });
    await expect(agentsNode).toHaveAttribute("aria-expanded", "true");
    await page.getByRole("treeitem", { name: "Code Reviewer" }).click();
    await expect(page.getByRole("treeitem", { name: "Code Reviewer" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    // 3. DatePicker opens calendar dialog and updates date
    await page.getByRole("button", { name: "Release date" }).click();
    await expect(page.getByRole("grid")).toBeVisible();
    await page.getByRole("button", { name: "Dec 18, 2026" }).click();
    await expect(page.getByRole("button", { name: "Release date" })).toContainText("Dec 18, 2026");

    // 4. Accordion expands second section
    await page.getByRole("button", { name: /Canvas & Docks/ }).click();
    await expect(page.getByText("Pan/zoom canvas viewport composed with ArtifactCanvasDock.")).toBeVisible();

    // 5. ResizableSplitPane keyboard adjustment
    const separator = page.getByRole("separator", { name: "Resize panes" });
    await separator.focus();
    await page.keyboard.press("ArrowRight");
    await expect(separator).toHaveAttribute("aria-valuenow", "40");

    // 6. CanvasViewport zoom controls
    await page.getByRole("button", { name: "Zoom in" }).click();
    await expect(page.locator(".ui-canvas-viewport__zoom")).toHaveText("120%");
    await page.getByRole("button", { name: "Reset view" }).click();
    await expect(page.locator(".ui-canvas-viewport__zoom")).toHaveText("100%");

    // 7. Compact density scales control height
    const comfortableHeight = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--ui-control-height-md").trim(),
    );
    await page.getByRole("button", { name: /Density:/ }).click();
    await expect(page.locator("html")).toHaveAttribute("data-density", "compact");
    const compactHeight = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--ui-control-height-md").trim(),
    );
    expect(compactHeight).not.toBe(comfortableHeight);

    // 8. Axe WCAG 2A/2AA check
    const axe = await new AxeBuilder({ page }).include("main").analyze();
    expect(axe.violations).toEqual([]);
  });
}

test("Catalog respects RTL layout and avoids horizontal overflow on 390px mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/catalog?dir=rtl&density=compact");
  await expect(page.locator('[data-catalog-ready="true"]')).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(2);
});
