import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function loadV028(
  page: Page,
  options: { theme?: "light" | "dark"; dir?: "ltr" | "rtl"; width?: number } = {},
) {
  const { theme = "light", dir = "ltr", width = 1280 } = options;
  await page.emulateMedia({ colorScheme: theme });
  await page.setViewportSize({ width, height: 844 });
  await page.goto("/v028");
  await page.locator("html").evaluate(
    (node, cfg) => {
      node.setAttribute("data-brand", "agents");
      node.setAttribute("data-theme", cfg.theme);
      node.setAttribute("dir", cfg.dir);
    },
    { theme, dir },
  );
}

for (const theme of ["light", "dark"] as const) {
  test(`Standalone Combobox search, disabled-skip keyboard navigation, clearable reset, UiLabelsProvider Chinese defaults, and Axe (${theme})`, async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await loadV028(page, { theme });

    // Verify Chinese UiLabelsProvider defaults without per-component labels
    await expect(page.getByRole("button", { name: "清除选项" })).toBeVisible();
    await expect(page.getByRole("button", { name: "清空搜索" })).toBeVisible();
    await expect(page.getByRole("button", { name: "复制 JSON" })).toBeVisible();
    await expect(page.getByRole("button", { name: "查看详情" })).toBeVisible();

    const input = page.getByRole("combobox", { name: "Primary model" });
    await expect(input).toHaveValue("Claude Sonnet");

    // Clear via clearable button
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(page.getByLabel("Selected standalone model")).toHaveText("none");

    // Open popup and verify keyboard skips disabled option
    await input.click();
    const listbox = page.getByRole("listbox", { name: "Primary model" });
    await expect(listbox).toBeVisible();

    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.getByLabel("Selected standalone model")).toHaveText("gemini-pro");
    await expect(input).toHaveValue("Gemini Pro");

    // Full-page Axe audit in baseline state (covers Combobox controls, UiLabelsProvider Chinese section, Badge/StatusPill)
    const baselineAxe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(baselineAxe.violations).toEqual([]);

    // Open again, filter by keyword, verify Axe on active Combobox + portaled popup
    await input.click();
    await input.fill("openai");
    await expect(page.getByRole("option")).toHaveCount(1);
    await expect(page.getByRole("option").first()).toContainText("GPT Mini");
    await expect(page.locator(".ui-combobox__popup")).toHaveCSS("opacity", "1");

    const openPopupAxe = await new AxeBuilder({ page })
      .include('[aria-label="Standalone combobox fixture"]')
      .include(".ui-combobox__popup")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(openPopupAxe.violations).toEqual([]);

    await page.keyboard.press("Escape");
    await expect(listbox).toHaveCount(0);
    expect(consoleErrors).toEqual([]);
  });

  test(`Combobox inside modal FormDrawer stacks via --ui-z-popover > --ui-z-modal, passes elementFromPoint hit-test, and passes Axe (${theme})`, async ({ page }) => {
    await loadV028(page, { theme });

    await page.getByRole("button", { name: "Open drawer with combobox" }).click();
    const dialog = page.getByRole("dialog", { name: "Cluster routing drawer" });
    await expect(dialog).toBeVisible();

    const regionInput = dialog.getByRole("combobox", { name: "Target region" });
    await regionInput.click();

    const listbox = page.getByRole("listbox", { name: "Target region" });
    await expect(listbox).toBeVisible();

    const euOption = page.getByRole("option", { name: /EU Central/ });
    await expect(euOption).toBeVisible();

    const stacking = await page.evaluate(() => {
      const positioner = document.querySelector(".ui-combobox__positioner") as HTMLElement | null;
      const drawerViewport = document.querySelector(".ui-drawer__viewport") as HTMLElement | null;
      const popup = document.querySelector(".ui-combobox__popup") as HTMLElement | null;
      const option = Array.from(document.querySelectorAll('[role="option"]')).find((el) =>
        el.textContent?.includes("EU Central"),
      ) as HTMLElement | undefined;
      if (!positioner || !drawerViewport || !popup || !option) return null;
      const rect = option.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      return {
        popoverZ: Number(getComputedStyle(positioner).zIndex),
        modalZ: Number(getComputedStyle(drawerViewport).zIndex),
        unobscured: Boolean(hit && (hit === option || option.contains(hit) || popup.contains(hit))),
      };
    });

    expect(stacking).not.toBeNull();
    expect(stacking!.popoverZ).toBeGreaterThan(stacking!.modalZ);
    expect(stacking!.unobscured).toBe(true);

    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(axe.violations).toEqual([]);

    // Escape closes only the Combobox popup while keeping FormDrawer open
    await page.keyboard.press("Escape");
    await expect(listbox).toHaveCount(0);
    await expect(dialog).toBeVisible();

    // Reopen and select option -> keeps FormDrawer open and updates value
    await regionInput.click();
    await expect(listbox).toBeVisible();
    await euOption.click();
    await expect(dialog).toBeVisible();
    await expect(page.getByLabel("Selected drawer region")).toHaveText("eu-central");
    await expect(regionInput).toHaveValue("EU Central");
  });

  test(`Tooltip wraps Badge and StatusPill via React 19 ref passthrough with aria-describedby and Axe (${theme})`, async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await loadV028(page, { theme });

    for (const [text, tip] of [
      ["Preview badge", "Early preview feature flag enabled"],
      ["Synced status", "All regional replicas synchronized"],
    ] as const) {
      const trigger = page.getByText(text);
      await trigger.hover();
      const tooltip = page.getByRole("tooltip", { name: tip });
      await expect(tooltip).toBeVisible();
      await expect(tooltip).toHaveCSS("opacity", "1");
      const tooltipId = await tooltip.getAttribute("id");
      expect(tooltipId).toBeTruthy();
      await expect(trigger).toHaveAttribute("aria-describedby", tooltipId!);

      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(axe.violations).toEqual([]);

      await page.mouse.move(0, 0);
      await expect(tooltip).toHaveCount(0);
    }

    expect(consoleErrors).toEqual([]);
  });
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`Combobox standalone and inside FormDrawer avoid horizontal overflow at 390px mobile (${dir})`, async ({ page }) => {
    await loadV028(page, { theme: "light", dir, width: 390 });

    const input = page.getByRole("combobox", { name: "Primary model" });
    await input.click();
    await expect(page.getByRole("listbox", { name: "Primary model" })).toBeVisible();

    const standaloneOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(standaloneOverflow).toBeLessThanOrEqual(1);

    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Open drawer with combobox" }).click();
    const dialog = page.getByRole("dialog", { name: "Cluster routing drawer" });
    await expect(dialog).toBeVisible();

    await dialog.getByRole("combobox", { name: "Target region" }).click();
    await expect(page.getByRole("listbox", { name: "Target region" })).toBeVisible();

    const drawerOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(drawerOverflow).toBeLessThanOrEqual(1);
  });
}
