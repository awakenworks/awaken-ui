import { expect, test, type Page } from "@playwright/test";

// Cause/effect decision table:
// W1 desktop + long editor scroll -> controls and assistant remain in view;
// W2 tall assistant + focus last input -> only its bounded rail scrolls;
// W3 collapse/reopen or Test/Design -> uncontrolled drafts remain unchanged;
// W4 compact LTR/RTL -> original modal Drawer retains the one conversation,
// traps focus, closes with Escape and restores its opener without losing drafts.
// W5 collapsed rail + product-controlled Describe -> visible assistant, same
// draft; hide from Describe -> Design, not an empty conversation viewport.

async function closeAssistant(page: Page) {
  await page.getByRole("dialog", { name: "Design assistant" }).getByRole("button", { name: "Hide assistant" }).click();
}

for (const direction of ["ltr", "rtl"]) {
  for (const width of [320, 1280]) for (const side of ["start", "end"]) {
    test(`initially collapsed ${side} rail gives ${width}px ${direction} editing the full width`, async ({ page }) => {
      // I1 initially collapsed + either rail side/direction/viewport -> no
      // empty reserved column and no accessible conversation controls. I2 user
      // Describe/reopen -> same mounted values; Design restores the full main
      // task. Native controls remain keyboard reachable, with zero overflow.
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/workbench?rail=collapsed&side=${side}`);
      await page.evaluate((dir) => { document.documentElement.dir = dir; }, direction);
      const editor = page.getByRole("region", { name: "Structured design" });
      const workbench = page.locator(".ui-design-workbench");
      const assertFocusedWidth = async () => {
        const available = await workbench.boundingBox();
        const focused = await editor.boundingBox();
        expect(focused!.width).toBeGreaterThanOrEqual(available!.width * 0.99);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      };
      await assertFocusedWidth();
      await expect(page.getByRole("textbox", { name: "Assistant message" })).toHaveCount(0);
      await page.getByLabel("Design field 1", { exact: true }).fill("focused manual draft");
      const modes = page.getByRole("group", { name: "Design modes" });
      const describe = modes.getByRole("button", { name: "Describe", exact: true });
      await describe.focus();
      await describe.press("Enter");
      // C6 mounted while hidden + revealed at real browser geometry -> the
      // shared composer has a visible native row and accepts keyboard input.
      // Value, visibility and reflow remain UI behavior, not a product command.
      await expect(page.getByLabel("Assistant message")).toBeVisible();
      await page.getByLabel("Assistant message").fill("retained optional request");
      if (width < 640) await closeAssistant(page);
      else await modes.getByRole("button", { name: "Design", exact: true }).click();
      await expect(page.getByLabel("Design field 1", { exact: true })).toHaveValue("focused manual draft");
      if (width >= 640) {
        const hide = modes.getByRole("button", { name: "Hide assistant" });
        await hide.click();
        await assertFocusedWidth();
        const show = modes.getByRole("button", { name: "Show assistant" });
        await expect(show).toBeFocused();
        await show.press("Enter");
      } else await describe.click();
      await expect(page.getByLabel("Assistant message")).toHaveValue("retained optional request");
    });
  }

  test(`desktop ${direction} workbench retains reachable controls and drafts`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/workbench");
    await page.evaluate((dir) => { document.documentElement.dir = dir; }, direction);
    await page.getByLabel("Design field 1", { exact: true }).fill("preserved draft");
    const viewport = page.locator(".workbench-gallery__scroll");
    await viewport.evaluate((node) => { node.scrollTop = 800; });
    const modes = page.getByRole("group", { name: "Design modes" });
    await expect(modes).toBeInViewport();
    const rail = page.getByRole("region", { name: "Design assistant" });
    await expect(rail.getByRole("heading")).toBeInViewport();
    const railBox = await rail.boundingBox();
    const modesBox = await modes.boundingBox();
    expect(railBox!.y).toBeGreaterThanOrEqual(modesBox!.y + modesBox!.height);
    expect(railBox!.y + railBox!.height).toBeLessThanOrEqual(900);
    const priorScroll = await viewport.evaluate((node) => node.scrollTop);
    await page.getByLabel("Assistant message").focus();
    await expect(page.getByLabel("Assistant message")).toBeInViewport();
    expect(await viewport.evaluate((node) => node.scrollTop)).toBe(priorScroll);
    await modes.getByRole("button", { name: "Hide assistant" }).click();
    await expect(rail).toBeHidden();
    await page.getByRole("button", { name: "Request assistance" }).click();
    await expect(rail).toBeVisible();
    await expect(modes.getByRole("button", { name: "Describe", exact: true })).toHaveAttribute("aria-pressed", "true");
    await modes.getByRole("button", { name: "Hide assistant" }).click();
    await expect(modes.getByRole("button", { name: "Design", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(rail).toBeHidden();
    await modes.getByRole("button", { name: "Show assistant" }).click();
    await modes.getByRole("button", { name: "Test", exact: true }).click();
    await page.getByLabel("Test input").fill("preserved test");
    await modes.getByRole("button", { name: "Design", exact: true }).click();
    await expect(page.getByLabel("Design field 1", { exact: true })).toHaveValue("preserved draft");
    await modes.getByRole("button", { name: "Test", exact: true }).click();
    await expect(page.getByLabel("Test input")).toHaveValue("preserved test");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test(`mobile ${direction} workbench keeps one retained assistant in the original Drawer`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/workbench?rail=collapsed");
    await page.evaluate((dir) => { document.documentElement.dir = dir; }, direction);
    await page.getByLabel("Design field 1", { exact: true }).fill("retained mobile configuration");
    const opener = page.getByRole("button", { name: "Request assistance" });
    await opener.click();
    const dialog = page.getByRole("dialog", { name: "Design assistant" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await page.getByLabel("Assistant message").fill("mobile draft");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    const modes = page.getByRole("group", { name: "Design modes" });
    await modes.getByRole("button", { name: "Review", exact: true }).click();
    await expect(page.getByRole("region", { name: "Review workspace" })).toBeVisible();
    await modes.getByRole("button", { name: "Show assistant" }).click();
    await expect(page.getByLabel("Assistant message")).toHaveValue("mobile draft");
    await closeAssistant(page);
    await modes.getByRole("button", { name: "Test", exact: true }).click();
    await page.getByLabel("Test input").fill("retained mobile test");
    await modes.getByRole("button", { name: "Design", exact: true }).click();
    await expect(page.getByLabel("Design field 1", { exact: true })).toHaveValue("retained mobile configuration");
    await modes.getByRole("button", { name: "Describe", exact: true }).click();
    await expect(page.getByLabel("Assistant message")).toHaveValue("mobile draft");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test("a hidden composer reflows its retained draft on reveal and viewport changes", async ({ page }) => {
  // C7 hidden mount -> reveal -> multiline input; C8 collapse/reveal at the
  // same width retains the same draft and sizing; C9 narrow RTL -> text reflows
  // within the real viewport. No fake DOM geometry or forced input activation.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/workbench?rail=collapsed");
  const modes = page.getByRole("group", { name: "Design modes" });
  await modes.getByRole("button", { name: "Describe", exact: true }).click();
  const input = page.getByLabel("Assistant message");
  const value = "Retained multiline draft\n".repeat(5);
  await input.fill(value);
  const measured = await input.evaluate(node => ({ height: node.clientHeight, content: node.scrollHeight }));
  expect(measured.height).toBeGreaterThan(0);
  expect(measured.height).toBe(measured.content);
  await modes.getByRole("button", { name: "Hide assistant" }).click();
  await modes.getByRole("button", { name: "Show assistant" }).click();
  await expect(input).toHaveValue(value);
  await expect(input).toBeVisible();
  await page.setViewportSize({ width: 360, height: 800 });
  await page.locator("html").evaluate(node => { node.setAttribute("dir", "rtl"); });
  await expect(page.getByRole("dialog", { name: "Design assistant" })).toBeVisible();
  await expect(input).toHaveValue(value);
  await input.fill("مسودة محفوظة\n".repeat(4));
  expect(await input.evaluate(node => node.clientHeight)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});


for (const direction of ["ltr", "rtl"] as const) test(`actual resize retains one rail and moves focus only for the ${direction} modal presentation`, async ({ page }) => {
  // DT-RESPONSIVE R1 container fits 360px rail + editor -> docked, free focus;
  // R2 actual browser resize cannot fit -> same child/DOM/draft in modal Drawer;
  // R3 Tab remains inside; R4 wider resize -> same child docked, no trap;
  // R5 collapse/reopen -> values and mount counters stay unchanged. No second
  // conversation/controller or fake CSS geometry can satisfy these assertions.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/workbench?width=360");
  await page.evaluate(dir => { document.documentElement.dir = dir; }, direction);
  const dock = page.getByRole("region", { name: "Design assistant" });
  await expect(dock).toBeVisible();
  expect(Math.round((await dock.boundingBox())!.width)).toBe(360);
  await page.getByLabel("Assistant note").fill("uncontrolled assistant draft");
  await page.getByLabel("Design field 1", { exact: true }).fill("retained editor draft");
  const lifecycle = await page.evaluate(() => window.workbenchRailLifecycle);
  expect(lifecycle!.mounts).toBeGreaterThan(0);
  await page.setViewportSize({ width: 720, height: 844 });
  const dialog = page.getByRole("dialog", { name: "Design assistant" });
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.evaluate(node => node.contains(document.activeElement))).toBe(true);
  await expect(page.getByLabel("Assistant note")).toHaveValue("uncontrolled assistant draft");
  for (let index = 0; index < 6; index++) {
    await page.keyboard.press("Tab");
    await expect.poll(() => dialog.evaluate(node => node.contains(document.activeElement))).toBe(true);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(dock).toBeVisible();
  await expect(page.getByLabel("Assistant note")).toHaveValue("uncontrolled assistant draft");
  await page.getByLabel("Design field 1", { exact: true }).focus();
  await page.keyboard.press("Escape"); await expect(dock).toBeVisible();
  const modes = page.getByRole("group", { name: "Design modes" });
  await modes.getByRole("button", { name: "Hide assistant" }).click();
  await modes.getByRole("button", { name: "Show assistant" }).click();
  await expect(page.getByLabel("Assistant note")).toHaveValue("uncontrolled assistant draft");
  await expect(page.getByLabel("Design field 1", { exact: true })).toHaveValue("retained editor draft");
  expect(await page.evaluate(() => window.workbenchRailLifecycle)).toEqual(lifecycle);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("a constrained editor uses the same Drawer even on a wide browser", async ({ page }) => {
  // DT-RESPONSIVE R6 viewport wide but actual editor container too narrow ->
  // original modal Drawer, not an overflowing 360px split or another assistant.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/workbench?width=360&container=744&rail=collapsed");
  const workbench = page.locator(".ui-design-workbench");
  await expect(workbench).toHaveAttribute("data-compact", "true");
  await page.getByRole("button", { name: "Request assistance" }).click();
  await expect(page.getByRole("dialog", { name: "Design assistant" })).toBeVisible();
  expect(await page.getByLabel("Assistant note").count()).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
