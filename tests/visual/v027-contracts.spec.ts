import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function loadV027(
  page: Page,
  options: { theme?: "light" | "dark"; dir?: "ltr" | "rtl"; width?: number } = {},
) {
  const { theme = "light", dir = "ltr", width = 1280 } = options;
  await page.emulateMedia({ colorScheme: theme });
  await page.setViewportSize({ width, height: 844 });
  await page.goto("/v027");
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
  test(`CSS @layer allows single-class unlayered override without !important (${theme})`, async ({ page }) => {
    await loadV027(page, { theme });

    const btn = page.getByRole("button", { name: "Layered ghost override" });
    await expect(btn).toBeVisible();
    const borderTopColor = await btn.evaluate((el) => getComputedStyle(el).borderTopColor);
    expect(borderTopColor).toBe("rgb(15, 118, 110)");

    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(axe.violations).toEqual([]);
  });

  test(`CommandPalette focus, no double outline, wrap skipping disabled, CJK IME guard, Escape restore, and Axe (${theme})`, async ({ page }) => {
    await loadV027(page, { theme });

    const trigger = page.getByRole("button", { name: "Open command palette" });
    await trigger.click();

    const combobox = page.getByRole("combobox");
    await expect(combobox).toBeFocused();

    // Even with an unlayered global `:focus-visible { outline: 2px solid ... }`,
    // `.ui-command-palette__input:focus-visible { outline: none !important; }` prevents double rings.
    const outlineStyle = await combobox.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outlineStyle).toBe("none");

    const options = page.getByRole("option");
    await expect(options).toHaveCount(3);
    await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");

    // ArrowDown skips the disabled middle item (index 1) and lands on index 2
    await page.keyboard.press("ArrowDown");
    await expect(options.nth(2)).toHaveAttribute("aria-selected", "true");
    // ArrowDown wraps back to index 0
    await page.keyboard.press("ArrowDown");
    await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");
    // ArrowUp wraps backwards to index 2 (skipping disabled index 1)
    await page.keyboard.press("ArrowUp");
    await expect(options.nth(2)).toHaveAttribute("aria-selected", "true");

    // CJK IME composition Enter must be ignored (palette stays open, output unchanged)
    await combobox.evaluate((input) => {
      const event = new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
        isComposing: true,
      });
      input.dispatchEvent(event);
    });
    await expect(page.getByRole("dialog", { name: "Workspace commands" })).toBeVisible();
    await expect(page.getByLabel("Selected command")).toHaveText("None");

    // Axe audit while CommandPalette is open in both Light & Dark
    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(axe.violations).toEqual([]);

    // Escape closes and restores focus to trigger
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Workspace commands" })).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test(`Tooltip keyboard focus, pre-existing aria-describedby preservation, Escape dismissal, and Axe (${theme})`, async ({ page }) => {
    await loadV027(page, { theme });

    const trigger = page.getByRole("button", { name: "Inspect tooltip" });
    await expect(trigger).toHaveAttribute("aria-describedby", "pre-existing-desc");

    // Keyboard focus via Tab from preceding button so :focus-visible / Base UI keyboard trigger opens Tooltip
    const paletteTrigger = page.getByRole("button", { name: "Open command palette" });
    await paletteTrigger.focus();
    await page.keyboard.press("Tab");
    await expect(trigger).toBeFocused();

    const tooltip = page.getByRole("tooltip");
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toHaveCSS("opacity", "1");
    const tooltipId = await tooltip.getAttribute("id");
    expect(tooltipId).toBeTruthy();

    const describedByWhileOpen = (await trigger.getAttribute("aria-describedby")) ?? "";
    const tokens = describedByWhileOpen.split(/\s+/).filter(Boolean);
    expect(tokens).toContain("pre-existing-desc");
    expect(tokens).toContain(tooltipId!);

    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(axe.violations).toEqual([]);

    await page.keyboard.press("Escape");
    await expect(tooltip).toHaveCount(0);
    await expect(trigger).toHaveAttribute("aria-describedby", "pre-existing-desc");
  });

  test(`FormDrawer pins footer flush to bottom edge, enforces dirty Escape discard guard, restores focus, and passes Axe (${theme})`, async ({ page }) => {
    await loadV027(page, { theme });

    const opener = page.getByRole("button", { name: "Open short form drawer" });
    await opener.click();

    const dialog = page.getByRole("dialog", { name: "Short workspace form" });
    await expect(dialog).toBeVisible();

    // Footer bottom edge must be flush with drawer bottom edge even with 1 short input
    const geometry = await dialog.evaluate((drawer) => {
      const footer = drawer.querySelector(".ui-dialog__footer");
      if (!footer) return null;
      const drawerRect = drawer.getBoundingClientRect();
      const footerRect = footer.getBoundingClientRect();
      return {
        drawerBottom: drawerRect.bottom,
        footerBottom: footerRect.bottom,
      };
    });
    expect(geometry).not.toBeNull();
    expect(geometry!.footerBottom).toBeGreaterThanOrEqual(geometry!.drawerBottom - 2);

    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(axe.violations).toEqual([]);

    // Tooltip opened inside a modal Drawer must stack above the drawer viewport via --ui-z-tooltip > --ui-z-modal
    const helpBtn = dialog.getByRole("button", { name: "Alias format help" });
    await helpBtn.hover();
    const drawerTooltip = page.getByRole("tooltip", { name: "Aliases are normalized to lowercase kebab-case" });
    await expect(drawerTooltip).toBeVisible();
    await expect(drawerTooltip).toHaveCSS("opacity", "1");

    const stacking = await page.evaluate(() => {
      const tooltipPositioner = document.querySelector(".ui-tooltip__positioner") as HTMLElement | null;
      const drawerViewport = document.querySelector(".ui-drawer__viewport") as HTMLElement | null;
      const tooltipPopup = document.querySelector(".ui-tooltip") as HTMLElement | null;
      if (!tooltipPositioner || !drawerViewport || !tooltipPopup) return null;
      const rect = tooltipPopup.getBoundingClientRect();
      const prevPointerEvents = tooltipPopup.style.pointerEvents;
      tooltipPopup.style.pointerEvents = "auto";
      let centerHit: Element | null = null;
      try {
        centerHit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      } finally {
        tooltipPopup.style.pointerEvents = prevPointerEvents;
      }
      const style = getComputedStyle(tooltipPopup);
      return {
        tooltipZ: Number(getComputedStyle(tooltipPositioner).zIndex),
        drawerZ: Number(getComputedStyle(drawerViewport).zIndex),
        inViewport:
          rect.width > 0 &&
          rect.height > 0 &&
          rect.top >= 0 &&
          rect.left >= 0 &&
          rect.bottom <= window.innerHeight &&
          rect.right <= window.innerWidth,
        visible: style.visibility === "visible" && Number(style.opacity) > 0,
        unobscured: Boolean(centerHit && (centerHit === tooltipPopup || tooltipPopup.contains(centerHit))),
      };
    });
    expect(stacking).not.toBeNull();
    expect(stacking!.tooltipZ).toBeGreaterThan(stacking!.drawerZ);
    expect(stacking!.inViewport).toBe(true);
    expect(stacking!.visible).toBe(true);
    expect(stacking!.unobscured).toBe(true);

    // Move pointer away so tooltip dismisses cleanly before testing dirty Escape discard guard
    await page.mouse.move(0, 0);
    await expect(drawerTooltip).toHaveCount(0);

    // Dirty the form, press Escape -> inline discard confirmation appears
    const input = dialog.getByLabel("Workspace alias");
    await input.fill("prod-primary");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("alert")).toBeVisible();

    // Confirming discard closes drawer and restores focus to opener
    await dialog.getByRole("button", { name: "Discard changes" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
  });
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`CommandPalette and FormDrawer avoid horizontal overflow at 390px mobile (${dir})`, async ({ page }) => {
    await loadV027(page, { theme: "light", dir, width: 390 });

    await page.getByRole("button", { name: "Open command palette" }).click();
    await expect(page.getByRole("dialog", { name: "Workspace commands" })).toBeVisible();

    const paletteOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(paletteOverflow).toBeLessThanOrEqual(1);

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Workspace commands" })).toHaveCount(0);

    await page.getByRole("button", { name: "Open short form drawer" }).click();
    await expect(page.getByRole("dialog", { name: "Short workspace form" })).toBeVisible();

    const drawerOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(drawerOverflow).toBeLessThanOrEqual(1);
  });
}
