import { expect, test, type Page } from "@playwright/test";

const IS_DEV = process.env.PLAYWRIGHT_MODE === "dev";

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

    const placeholderResponse = await request.get("/work/__placeholder__");
    expect(placeholderResponse.status()).toBe(404);
  });

  test.describe("production draft gating", () => {
    test.skip(IS_DEV, "Runs against production build");

    test("returns 404 for draft case studies and omits case-study links on home", async ({
      page,
      request,
    }) => {
      const errors = trackPageErrors(page);

      const aniugnayResponse = await request.get("/work/aniugnay");
      expect(aniugnayResponse.status()).toBe(404);

      const brewscoutResponse = await request.get("/work/brewscout");
      expect(brewscoutResponse.status()).toBe(404);

      await page.goto("/");
      await expect(
        page.getByRole("link", { name: "Read the case study" }),
      ).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });

  test.describe("development case study rendering", () => {
    test.skip(!IS_DEV, "Runs against pnpm dev");

    test("renders AniUgnay with h1, four MDX h2s, facts, screenshot, and next-project navigation", async ({
      page,
    }) => {
      const errors = trackPageErrors(page);
      const response = await page.goto("/work/aniugnay");
      expect(response?.status()).toBe(200);

      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(
        page.getByRole("heading", { level: 1, name: "AniUgnay" }),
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

      const heroImage = page.locator("main img").first();
      await expect(heroImage).toBeVisible();
      await expect
        .poll(() =>
          heroImage.evaluate(
            (el) =>
              (el as HTMLImageElement).complete &&
              (el as HTMLImageElement).naturalWidth > 0,
          ),
        )
        .toBe(true);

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
});
