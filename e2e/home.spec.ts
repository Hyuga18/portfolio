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
  }) => {
    const errors = trackPageErrors(page);
    await page.goto("/");

    const h1s = page.getByRole("heading", { level: 1 });
    await expect(h1s).toHaveCount(1);
    await expect(h1s.first()).toHaveAccessibleName("Meinard Ga");

    for (const id of ["work", "experience", "about", "education", "contact"]) {
      const h2 = page.locator(`#${id} h2`);
      await expect(h2).toHaveCount(1);
      await expect(h2).toBeVisible();
    }

    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(bodyText).not.toContain("976");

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

    const images = page.locator("main img");
    await expect(images).toHaveCount(5);
    for (let i = 0; i < 5; i += 1) {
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
