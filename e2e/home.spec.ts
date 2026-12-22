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

test.describe("home page structure and links", () => {
  test("has one h1 named Meinard Ga, section h2s, <=5 type sizes, valid links, and no phone number", async ({
    page,
    request,
  }) => {
    const errors = trackPageErrors(page);
    const homeResponse = await page.goto("/");
    expect(homeResponse?.status()).toBe(200);
    const homeHeaders = homeResponse?.headers() ?? {};
    expect(homeHeaders["x-content-type-options"]).toBe("nosniff");
    expect(homeHeaders["x-frame-options"]).toBe("DENY");
    expect(homeHeaders["referrer-policy"]).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(homeHeaders["permissions-policy"]).toBe(
      "camera=(), microphone=(), geolocation=()",
    );
    expect(homeHeaders["content-security-policy"]).toContain(
      "default-src 'self'",
    );
    expect(homeHeaders["content-security-policy"]).toContain(
      "frame-ancestors 'none'",
    );
    expect(homeHeaders["cross-origin-opener-policy"]).toBe("same-origin");
    expect(homeHeaders["x-dns-prefetch-control"]).toBe("off");
    expect(homeHeaders["x-powered-by"]).toBeUndefined();

    const h1s = page.getByRole("heading", { level: 1 });
    await expect(h1s).toHaveCount(1);
    await expect(h1s.first()).toHaveAccessibleName("Meinard Ga");

    await expect(
      page.getByText("React and Next.js in front, NestJS and Postgres behind."),
    ).toBeVisible();

    const cvResponse = await request.get("/Meinard_Ga_Resume.pdf");
    expect(cvResponse.status()).toBe(200);
    expect(cvResponse.headers()["content-type"]).toContain("application/pdf");
    expect(cvResponse.headers()["x-content-type-options"]).toBe("nosniff");
    expect(cvResponse.headers()["x-frame-options"]).toBe("DENY");

    for (const id of [
      "stack",
      "work",
      "experience",
      "more-projects",
      "about",
      "education",
      "contact",
    ]) {
      const h2 = page.locator(`#${id} h2`);
      await expect(h2).toHaveCount(1);
      await expect(h2).toBeVisible();
    }

    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(bodyText).not.toMatch(/(?:\+63|0)[\s.-]*9\d{2}/);

    const cvLinks = page.getByRole("link", { name: "Download CV" });
    const cvCount = await cvLinks.count();
    expect(cvCount).toBeGreaterThanOrEqual(1);
    for (let i = 0; i < cvCount; i += 1) {
      await expect(cvLinks.nth(i)).toHaveAttribute(
        "href",
        "/Meinard_Ga_Resume.pdf",
      );
    }

    const externalRels = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLAnchorElement>("a[href]"))
        .filter((link) => /^https?:\/\//.test(link.getAttribute("href") ?? ""))
        .map((link) => ({
          href: link.getAttribute("href"),
          rel: link.getAttribute("rel") ?? "",
        })),
    );
    expect(externalRels.length).toBeGreaterThanOrEqual(2);
    for (const item of externalRels) {
      expect(item.rel).toContain("noopener");
    }

    const mailtoBox = await page
      .locator('a[href^="mailto:"]')
      .first()
      .boundingBox();
    expect(mailtoBox).not.toBeNull();
    expect(mailtoBox!.height).toBeGreaterThanOrEqual(44);

    const distinctSizes = await page.evaluate(() => {
      const sizes = new Set<string>();
      for (const el of document.querySelectorAll<HTMLElement>("body *")) {
        if (!el.offsetParent) continue;
        const hasOwnText = Array.from(el.childNodes).some(
          (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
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

    const images = page.locator('main img:not([src*="stack-still"])');
    await expect(images).toHaveCount(7);
    for (let i = 0; i < 7; i += 1) {
      const img = images.nth(i);
      await img.scrollIntoViewIfNeeded();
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

    const devRouteResponse = await request.get("/dev/stack-still");
    expect(devRouteResponse.status()).toBe(404);
    expect(await devRouteResponse.text()).not.toContain("StackStillClient");

    const robotsResponse = await request.get("/robots.txt");
    expect(robotsResponse.status()).toBe(200);
    const robotsText = await robotsResponse.text();
    expect(robotsText).toContain("Allow: /");
    expect(robotsText).toContain("/sitemap.xml");

    const sitemapResponse = await request.get("/sitemap.xml");
    expect(sitemapResponse.status()).toBe(200);
    const sitemapText = await sitemapResponse.text();
    expect(sitemapText).toContain("<urlset");
    expect(sitemapText).toContain("/work/aniugnay");
    expect(sitemapText).toContain("/work/brewscout");
    expect(sitemapText).not.toContain("/work/csc-live");

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /^https?:\/\//,
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /^https?:\/\/.*\/opengraph-image\.png/,
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
      "content",
      /^https?:\/\/.*\/opengraph-image\.png/,
    );

    expect(errors).toEqual([]);
  });

  test("activates the hero rim light in dark mode only", async ({ page }) => {
    const errors = trackPageErrors(page);
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");

    const rim = page.locator(".hero-rim-light");
    await expect(rim).toHaveCount(1);
    await expect
      .poll(() => rim.evaluate((el) => getComputedStyle(el).opacity))
      .toBe("0");

    await page.emulateMedia({ colorScheme: "dark" });
    await expect
      .poll(() => rim.evaluate((el) => Number(getComputedStyle(el).opacity)))
      .toBeCloseTo(0.22, 2);

    await page.getByRole("button", { name: "Theme: System" }).click();
    await expect(
      page.getByRole("button", { name: "Theme: Light" }),
    ).toBeVisible();
    await expect
      .poll(() => rim.evaluate((el) => getComputedStyle(el).opacity))
      .toBe("0");

    expect(errors).toEqual([]);
  });

  test("Copy email button gives visible feedback on click", async ({
    page,
    context,
  }) => {
    const errors = trackPageErrors(page);
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");

    const copyButton = page.getByRole("button", { name: "Copy email" });
    await copyButton.scrollIntoViewIfNeeded();
    await copyButton.click();

    await expect(page.getByRole("status")).toHaveText("Copied");
    expect(errors).toEqual([]);
  });

  test("reveals below-the-fold sections with 24px rise on scroll", async ({
    page,
  }) => {
    const errors = trackPageErrors(page);
    await page.goto("/");

    const contactReveal = page.locator("#contact [data-reveal]").first();
    await expect(contactReveal).toHaveCount(1);
    await expect(contactReveal).not.toHaveAttribute("data-revealed");

    const beforeScroll = await contactReveal.evaluate((el) => {
      const style = getComputedStyle(el);
      return { opacity: style.opacity, transform: style.transform };
    });
    expect(beforeScroll.opacity).toBe("0");
    expect(beforeScroll.transform).toBe("matrix(1, 0, 0, 1, 0, 24)");

    await contactReveal.scrollIntoViewIfNeeded();
    await expect(contactReveal).toHaveAttribute("data-revealed", "");
    await expect
      .poll(() => contactReveal.evaluate((el) => getComputedStyle(el).opacity))
      .toBe("1");
    await expect
      .poll(() =>
        contactReveal.evaluate((el) => getComputedStyle(el).transform),
      )
      .toBe("none");

    expect(errors).toEqual([]);
  });

  test("fades without rise under reduced motion", async ({ page }) => {
    const errors = trackPageErrors(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    const contactReveal = page.locator("#contact [data-reveal]").first();
    await expect(contactReveal).toHaveCount(1);
    await expect(contactReveal).not.toHaveAttribute("data-revealed");

    const beforeScroll = await contactReveal.evaluate((el) => {
      const style = getComputedStyle(el);
      return { opacity: style.opacity, transform: style.transform };
    });
    expect(beforeScroll.opacity).toBe("0");
    expect(beforeScroll.transform).toBe("none");

    await contactReveal.scrollIntoViewIfNeeded();
    await expect(contactReveal).toHaveAttribute("data-revealed", "");
    await expect
      .poll(() => contactReveal.evaluate((el) => getComputedStyle(el).opacity))
      .toBe("1");

    expect(errors).toEqual([]);
  });
});
