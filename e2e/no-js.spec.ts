import { expect, test } from "@playwright/test";

function computeEffectiveOpacity(el: Element): number {
  let opacity = 1;
  let current: Element | null = el;
  while (current) {
    opacity *= Number(getComputedStyle(current).opacity);
    current = current.parentElement;
  }
  return opacity;
}

test.describe("JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false });

  test("renders every section heading and contact email at effective opacity 1 without JS", async ({
    page,
  }) => {
    await page.goto("/");

    const htmlClasses = await page.locator("html").getAttribute("class");
    expect(htmlClasses ?? "").not.toMatch(/\bjs\b/);

    for (const selector of [
      "h1",
      ".hero-figure img",
      '#stack img[src*="stack-still"]',
    ]) {
      const el = page.locator(selector).first();
      await expect(el).toBeVisible();
      const effectiveOpacity = await el.evaluate(computeEffectiveOpacity);
      expect(effectiveOpacity).toBe(1);
    }

    for (const id of [
      "stack",
      "work",
      "experience",
      "more-projects",
      "about",
      "education",
      "contact",
    ]) {
      const heading = page.locator(`#${id} h2`);
      await expect(heading).toBeVisible();
      const effectiveOpacity = await heading.evaluate(computeEffectiveOpacity);
      expect(effectiveOpacity).toBe(1);
    }

    const emailLink = page.locator('a[href^="mailto:"]').first();
    await expect(emailLink).toBeVisible();
    const emailOpacity = await emailLink.evaluate(computeEffectiveOpacity);
    expect(emailOpacity).toBe(1);
  });
});
