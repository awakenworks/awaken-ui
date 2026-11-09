import { expect, test } from "@playwright/test";

for (const direction of ["ltr", "rtl"] as const) {
  test(`approval withholding preserves native rejection and notes (${direction})`, async ({ page }) => {
    // Browser rules A2/A5: caller-withheld approval + no pending -> disabled
    // Allow, native pointer/keyboard Deny and retained note. Changing only
    // availability is inert. A3/A4 pending dominates both decisions and notes;
    // completion restores the caller-selected state, without any implicit action.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/chat");
    await page.evaluate(dir => { document.documentElement.dir = dir; }, direction);
    const fixture = page.getByRole("region", { name: "Decision fixture" });
    const note = fixture.getByRole("textbox", { name: "Decision note" });
    const allow = fixture.getByRole("button", { name: "Allow", exact: true });
    const deny = fixture.getByRole("button", { name: "Deny", exact: true });
    await note.fill("Keep this exact reason · 保留理由");
    const originalNote = await note.elementHandle();
    await expect(allow).toBeDisabled();
    await expect(deny).toBeEnabled();
    await note.focus();
    await page.keyboard.press("Tab");
    await expect(deny).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(fixture.getByLabel("Rejection count")).toHaveText("1");
    await page.keyboard.press("Tab");
    await expect(allow).not.toBeFocused();
    await fixture.getByLabel("Withhold approval").uncheck();
    expect(await note.evaluate((node, original) => node === original, originalNote)).toBe(true);
    await expect(note).toHaveValue("Keep this exact reason · 保留理由");
    await expect(fixture.getByLabel("Approval count")).toHaveText("0");
    await expect(fixture.getByLabel("Rejection count")).toHaveText("1");
    await allow.click();
    await expect(fixture.getByLabel("Approval count")).toHaveText("1");
    await fixture.getByLabel("Decision pending").check();
    await expect(allow).toBeDisabled();
    await expect(deny).toBeDisabled();
    await expect(note).toBeDisabled();
    await fixture.getByLabel("Withhold approval").check();
    await fixture.getByLabel("Decision pending").uncheck();
    await expect(allow).toBeDisabled();
    await expect(deny).toBeEnabled();
    await expect(note).toHaveValue("Keep this exact reason · 保留理由");
    await deny.click();
    await expect(fixture.getByLabel("Rejection count")).toHaveText("2");
    await expect(fixture.getByLabel("Approval count")).toHaveText("1");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
