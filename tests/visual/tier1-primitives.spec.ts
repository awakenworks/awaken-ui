import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const direction of ["ltr", "rtl"] as const) {
  for (const width of [1280, 390]) {
    test(`Tier-1 ConfirmCard & VerifiedCitationBar pass axe-core and avoid horizontal overflow at ${width} ${direction}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/tier1");
      await page.locator("html").evaluate((node, dir) => {
        node.setAttribute("dir", dir);
      }, direction);

      await expect(page.getByRole("region", { name: "Publish workspace policy" })).toBeVisible();
      // Only verified safe href renders as a link; unverified and javascript: never render links
      const citationRegion = page.getByRole("region", { name: "Referenced records" });
      await expect(citationRegion.getByRole("link")).toHaveCount(1);
      await expect(citationRegion.getByRole("link", { name: /awf:invoice\/inv-42/ })).toBeVisible();
      await expect(citationRegion.getByText("Unverified reference")).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);

      const axeResults = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(axeResults.violations).toEqual([]);
    });
  }
}

test("TaskTray yields beneath open modal Dialog and remains clickable after Dialog closes", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 844 });
  await page.goto("/tier1");

  await page.getByRole("button", { name: "Start slow task" }).click();
  await page.getByRole("button", { name: "Fail task" }).click();
  const tray = page.getByRole("region", { name: "Background tasks" });
  await expect(tray).toBeVisible();

  await page.getByRole("button", { name: "Open modal dialog" }).click();
  const dialog = page.getByRole("dialog", { name: "Confirm action" });
  const save = dialog.getByRole("button", { name: "Save modal" });
  await expect(save).toBeVisible();

  // Force bounding-box overlap to prove TaskTray yields below the modal layer
  const box = await save.boundingBox();
  expect(box).not.toBeNull();
  await tray.evaluate((el, rect) => {
    Object.assign((el as HTMLElement).style, {
      inset: "auto",
      top: `${rect!.y}px`,
      left: `${rect!.x}px`,
      width: `${rect!.width}px`,
    });
  }, box);

  await save.click({ timeout: 5000 });
  await expect(dialog).toHaveCount(0);

  await tray.evaluate((el) => el.removeAttribute("style"));
  await page.getByRole("button", { name: "Dismiss task" }).click();
  await expect(tray).toHaveCount(0);
});

test("AdaptiveDetailPanel retains input across real viewport resize and CopilotDock sets auxiliary yield on 1440px", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/tier1");

  await page.getByRole("button", { name: "Open detail panel" }).click();
  const noteInput = page.getByLabel("Detail note");
  await noteInput.fill("Survives resize");
  await expect(page.locator(".ui-adaptive-detail")).toBeVisible();

  // Resize below 72rem -> transitions to overlay Drawer while keeping mounted input value
  await page.setViewportSize({ width: 768, height: 900 });
  await expect(page.getByLabel("Detail note")).toHaveValue("Survives resize");
  await page.getByRole("button", { name: "Close detail" }).click();

  // CopilotDock at 1440px (between 80rem and 105rem) sets data-yield-auxiliary="true"
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Toggle copilot dock" }).click();
  const dock = page.locator(".ui-copilot-dock");
  await expect(dock).toHaveAttribute("data-open", "true");
  await expect(dock).toHaveAttribute("data-yield-auxiliary", "true");

  await page.getByRole("button", { name: "Switch dock context" }).click();
  await expect(page.getByText(/Context switched to Runs/)).toBeVisible();
});

test("FormDrawer intercepts dirty Escape/Cancel dismissal and preserves input in real Chromium", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 844 });
  await page.goto("/tier1");

  await page.getByRole("button", { name: "Open form drawer" }).click();
  const dialog = page.getByRole("dialog", { name: "Configure webhook" });
  await expect(dialog).toBeVisible();

  const input = dialog.getByLabel("Webhook URL");
  await input.fill("https://hooks.example.com/v1");

  // Attempt close via Escape while dirty -> intercepted with inline discard prompt
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("alert")).toContainText("You have unsaved changes");
  await expect(input).toHaveValue("https://hooks.example.com/v1");

  // Keep editing dismisses the warning without closing
  await dialog.getByRole("button", { name: "Keep editing" }).click();
  await expect(dialog.getByRole("alert")).toHaveCount(0);
  await expect(dialog).toBeVisible();

  // Cancel -> Discard closes cleanly
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await dialog.getByRole("button", { name: "Discard changes" }).click();
  await expect(dialog).toHaveCount(0);
});
