import { expect, test, type Page } from "@playwright/test";

function trackPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push(msg.text());
    }
  });
  return errors;
}

test.describe("case study routes (/work/[slug])", () => {
  test("returns 404 for unknown slugs and non-case-study projects", async ({
    request,
  }) => {
    const unknownResponse = await request.get("/work/does-not-exist");
    expect(unknownResponse.status()).toBe(404);

    const cscLiveResponse = await request.get("/work/csc-live");
    expect(cscLiveResponse.status()).toBe(404);

    const aiDetectorResponse = await request.get("/work/ai-detector-paper");
    expect(aiDetectorResponse.status()).toBe(404);

    const placeholderResponse = await request.get("/work/__placeholder__");
    expect(placeholderResponse.status()).toBe(404);
  });

  test("links both published case studies from home and renders AniUgnay and Brewscout end to end", async ({
    page,
  }, testInfo) => {
    const errors = trackPageErrors(page);

    await page.goto("/");
    const caseStudyLinks = page.getByRole("link", {
      name: "Read the case study",
    });
    await expect(caseStudyLinks).toHaveCount(2);

    const response = await page.goto("/work/aniugnay");
    expect(response?.status()).toBe(200);

    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: "AniUgnay" }),
    ).toBeVisible();
    await expect(page.getByText("2026 – present")).toBeVisible();

    for (const heading of [
      "The problem",
      "What I built",
      "The hardest part",
      "What I'd do next",
    ]) {
      await expect(
        page.getByRole("heading", { level: 2, name: heading }),
      ).toBeVisible();
    }

    const aniImages = page.getByRole("main").locator("img");
    await expect(aniImages).toHaveCount(3);
    for (let i = 0; i < 3; i += 1) {
      const img = aniImages.nth(i);
      await img.scrollIntoViewIfNeeded();
      await expect(img).toBeVisible();
      await expect
        .poll(() =>
          img.evaluate(
            (el) =>
              (el as HTMLImageElement).complete &&
              (el as HTMLImageElement).naturalWidth > 0,
          ),
        )
        .toBe(true);
    }

    for (const id of [
      "aniugnay-the-problem",
      "aniugnay-what-i-built",
      "aniugnay-the-hardest-part",
      "aniugnay-what-id-do-next",
    ]) {
      await expect(page.locator(`h2#${id}`)).toHaveCount(1);
    }

    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(bodyText).not.toMatch(/(?:\+63|0)[\s.-]*9\d{2}/);

    const distinctSizes = await page.evaluate(() => {
      const sizes = new Set<string>();
      for (const el of document.querySelectorAll<HTMLElement>("body *")) {
        if (!el.offsetParent) continue;
        const hasOwnText = Array.from(el.childNodes).some(
          (node) =>
            node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
        );
        if (hasOwnText) {
          sizes.add(getComputedStyle(el).fontSize);
        }
      }
      return Array.from(sizes);
    });
    expect(distinctSizes.length).toBeLessThanOrEqual(5);

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);

    const liveLink = page.getByRole("link", { name: "Open the live site" });
    await expect(liveLink).toHaveAttribute("href", "https://aniugnay.me");
    await expect(liveLink).toHaveAttribute("rel", /noopener/);

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/work\/aniugnay$/,
    );

    const externalRels = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLAnchorElement>("a[href]"))
        .filter((link) => /^https?:\/\//.test(link.getAttribute("href") ?? ""))
        .map((link) => link.getAttribute("rel") ?? ""),
    );
    expect(externalRels.length).toBeGreaterThanOrEqual(1);
    for (const rel of externalRels) {
      expect(rel).toContain("noopener");
    }

    await page.getByRole("link", { name: /Brewscout/i }).click();
    await expect(page).toHaveURL(/\/work\/brewscout$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Brewscout" }),
    ).toBeVisible();

    for (const heading of [
      "The problem",
      "What I built",
      "The hardest part",
      "What I'd do next",
    ]) {
      await expect(
        page.getByRole("heading", { level: 2, name: heading }),
      ).toBeVisible();
    }

    const brewImages = page.getByRole("main").locator("img");
    await expect(brewImages).toHaveCount(3);
    for (let i = 0; i < 3; i += 1) {
      const img = brewImages.nth(i);
      await img.scrollIntoViewIfNeeded();
      await expect(img).toBeVisible();
      await expect
        .poll(() =>
          img.evaluate(
            (el) =>
              (el as HTMLImageElement).complete &&
              (el as HTMLImageElement).naturalWidth > 0,
          ),
        )
        .toBe(true);
    }

    for (const id of [
      "brewscout-the-problem",
      "brewscout-what-i-built",
      "brewscout-the-hardest-part",
      "brewscout-what-id-do-next",
    ]) {
      await expect(page.locator(`h2#${id}`)).toHaveCount(1);
    }

    if (testInfo.project.name === "desktop") {
      await page.evaluate(() => window.scrollTo(0, 0));
      const sectionNav = page.getByRole("navigation", {
        name: "Case study sections",
      });
      await expect(sectionNav).toBeVisible();
      await sectionNav
        .getByRole("link", { name: "The hardest part" })
        .click();
      await expect(page).toHaveURL(
        /\/work\/brewscout#brewscout-the-hardest-part$/,
      );
      await expect(
        page.locator("h2#brewscout-the-hardest-part"),
      ).toBeInViewport();
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(0);
    }

    const brewscoutText = await page.evaluate(() => document.body.innerText);
    expect(brewscoutText).not.toMatch(/(?:\+63|0)[\s.-]*9\d{2}/);

    const brewscoutSizes = await page.evaluate(() => {
      const sizes = new Set<string>();
      for (const el of document.querySelectorAll<HTMLElement>("body *")) {
        if (!el.offsetParent) continue;
        const hasOwnText = Array.from(el.childNodes).some(
          (node) =>
            node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
        );
        if (hasOwnText) {
          sizes.add(getComputedStyle(el).fontSize);
        }
      }
      return Array.from(sizes);
    });
    expect(brewscoutSizes.length).toBeLessThanOrEqual(5);

    const brewscoutOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(brewscoutOverflow).toBe(false);

    const repoLink = page.getByRole("link", { name: "View source" });
    await expect(repoLink).toHaveAttribute(
      "href",
      "https://github.com/Hyuga18/Brewscout",
    );
    await expect(repoLink).toHaveAttribute("rel", /noopener/);

    expect(errors).toEqual([]);
  });
});
