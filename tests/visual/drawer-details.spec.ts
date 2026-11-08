import { expect, test } from "@playwright/test";

for (const direction of ["ltr", "rtl"] as const) test(`dismissible details retain one child through real ${direction} resize and explicit close`, async ({ page }) => {
  // DD1 inline -> outside focus/Escape stays open; DD2 repeated resize to
  // modal -> same uncontrolled input/child counters, actual Tab containment;
  // DD3 nested confirmation owns Escape; DD4 inside Escape -> exact opener;
  // DD5 removed opener -> explicit stable fallback; DD6 scope unmount -> one
  // cleanup. Presentation never remounts an input/controller or performs work.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/drawer-details");
  await page.evaluate(dir => { document.documentElement.dir = dir; }, direction);
  const opener = page.getByRole("button", { name: "Open retained detail" });
  await opener.click();
  const inline = page.getByRole("region", { name: "Retained details" });
  await expect(inline).toBeVisible();
  await expect.poll(() => inline.evaluate(node => node.contains(document.activeElement))).toBe(true);
  const input = page.getByLabel("Retained detail draft");
  await input.fill("Unsent detail and command state");
  const original = await input.elementHandle();
  const lifecycle = await page.evaluate(() => window.drawerDetailLifecycle);
  const outside = page.getByLabel("Other page input");
  await outside.focus(); await page.keyboard.press("Escape");
  await expect(inline).toBeVisible(); await expect(outside).toBeFocused();
  for (const width of [720, 1280, 390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const popup = page.getByRole(width < 1000 ? "dialog" : "region", { name: "Retained details" });
    await expect(popup).toBeVisible();
    expect(await original!.evaluate(node => node.isConnected)).toBe(true);
    await expect(input).toHaveValue("Unsent detail and command state");
    expect(await page.evaluate(() => window.drawerDetailLifecycle)).toEqual(lifecycle);
    if (width < 1000) for (let index = 0; index < 5; index++) {
      await page.keyboard.press("Tab");
      await expect.poll(() => popup.evaluate(node => node.contains(document.activeElement))).toBe(true);
    }
  }
  await page.getByRole("button", { name: "Review change", exact: true }).click();
  const confirmation = page.getByRole("alertdialog", { name: "Review detail change?" });
  await expect(confirmation).toBeVisible();
  await expect(confirmation.getByRole("button", { name: "Keep editing", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(confirmation).toHaveCount(0); await expect(inline).toBeVisible();
  await page.getByRole("button", { name: "Review change", exact: true }).click();
  await expect(confirmation.getByRole("button", { name: "Keep editing", exact: true })).toBeFocused();
  // DD7 a higher confirmation already owns focus while the lower dock becomes
  // modal: resize must not hide it, steal focus or replace the return origin.
  for (const width of [390, 1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator(".ui-drawer")).toHaveAttribute("data-presentation", width < 1000 ? "overlay" : "inline");
    await expect(confirmation.getByRole("button", { name: "Keep editing", exact: true })).toBeFocused();
  }
  // A transient body focus cannot promote the lower dialog while the higher
  // modal remains connected/open. Do not derive ownership from focus alone.
  await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  await expect(confirmation).toBeVisible();
  await expect(page.locator(".ui-drawer")).not.toHaveAttribute("aria-modal");
  // A real pointer click must reach the upper decision: a visually lower
  // retained host cannot intercept it after being moved to document.body.
  await confirmation.getByRole("button", { name: "Keep editing", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  const resumed = page.getByRole("dialog", { name: "Retained details" });
  await expect(resumed).toBeVisible(); await expect(resumed).toHaveAttribute("aria-modal", "true");
  await input.click(); await expect(input).toBeFocused(); await page.keyboard.press("Escape");
  await expect(resumed).toBeHidden(); await expect(opener).toBeFocused();
  await opener.click(); await expect(input).toHaveValue("Unsent detail and command state");
  expect(await page.evaluate(() => window.drawerDetailLifecycle)).toEqual(lifecycle);
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(inline).toBeVisible();
  await page.getByRole("button", { name: "Remove original row" }).click();
  await input.focus(); await page.keyboard.press("Escape");
  await expect(inline).toBeHidden(); await expect(page.getByRole("heading", { name: "Original detail list" })).toBeFocused();
  await page.getByRole("button", { name: "End detail scope" }).click();
  await expect.poll(() => page.evaluate(() => window.drawerDetailLifecycle)).toEqual({ mounts: lifecycle!.mounts, unmounts: lifecycle!.unmounts + 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
