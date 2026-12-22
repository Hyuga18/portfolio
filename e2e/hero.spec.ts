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

async function scrollToStack(page: Page) {
  await page.locator("#stack").scrollIntoViewIfNeeded();
  await page
    .locator("#stack-heading")
    .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
}

const PORTRAIT_NAME = "Meinard Ga in a dark suit, looking to the side";

test.describe("Hero portrait, 3D Stack section and still fallback", () => {
  test("shows the still image and no canvas under reduced motion", async ({
    page,
  }) => {
    const errors = trackPageErrors(page);
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await page.goto("/");
    await scrollToStack(page);

    await expect(page.locator("canvas")).toHaveCount(0);

    const still = page.locator('img[src*="stack-still"]').first();
    await expect(still).toBeVisible();
    await expect
      .poll(() =>
        still.evaluate(
          (el) =>
            (el as HTMLImageElement).complete &&
            (el as HTMLImageElement).naturalWidth > 0,
        ),
      )
      .toBe(true);

    const h1Opacity = await page
      .locator("h1")
      .evaluate((el) => getComputedStyle(el).opacity);
    expect(h1Opacity).toBe("1");
    expect(errors).toEqual([]);
  });

  test("mounts the live 3D canvas with accessible label under default settings", async ({
    page,
  }) => {
    const errors = trackPageErrors(page);
    await page.goto("/");
    await scrollToStack(page);

    const canvas = page.locator(
      'canvas[role="img"][aria-label="The Stack: three layers, interface on top, API in the middle, data at the base."]',
    );
    await expect(canvas).toBeVisible({ timeout: 15_000 });
    expect(errors).toEqual([]);
  });

  test("shows the portrait and copy without waiting for any 3D file", async ({
    page,
  }) => {
    // Never answered: if the hero depended on the models or board textures, it would stay hidden.
    await page.route("**/models/*", () => {});
    try {
      await page.goto("/", { waitUntil: "domcontentloaded" });

      const portrait = page.getByRole("img", { name: PORTRAIT_NAME });
      await expect(portrait).toBeVisible();
      await expect
        .poll(() =>
          portrait.evaluate((el) => (el as HTMLImageElement).naturalWidth > 0),
        )
        .toBe(true);
      await expect(
        page.getByText("React and Next.js in front, NestJS and Postgres behind."),
      ).toBeVisible();
    } finally {
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  test("returns to the still image when the WebGL context is lost", async ({
    page,
  }) => {
    await page.goto("/");
    await scrollToStack(page);
    const canvas = page.locator("#stack canvas");
    // Labelled once WebGL is running. The loss listener attaches just after, hence the retry.
    await expect(page.locator('#stack canvas[role="img"]')).toBeAttached({
      timeout: 15_000,
    });
    await expect(async () => {
      await page.evaluate(() =>
        document
          .querySelector("#stack canvas")
          ?.dispatchEvent(new Event("webglcontextlost", { cancelable: true })),
      );
      await expect(canvas).toHaveCount(0, { timeout: 500 });
    }).toPass({ timeout: 10_000 });
    await expect(page.locator('#stack img[src*="stack-still"]')).toBeVisible();
  });

  test("highlights a layer's result when its row is hovered", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Hover needs a mouse");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const row = page.locator("#stack li").nth(1);
    await row.hover();
    await expect(row).toHaveAttribute("data-active", "true");
    await page.mouse.move(0, 0);
    await expect(row).not.toHaveAttribute("data-active");
  });

  test("keeps h1, photo, and still image visible when the 3D chunk is aborted", async ({
    page,
  }) => {
    let abortedChunks = 0;

    await page.route("**/_next/static/chunks/*.js", async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      if (
        body.includes("webglcontextlost") ||
        body.includes("transmissionResolutionScale") ||
        body.includes("WebGLRenderer")
      ) {
        abortedChunks += 1;
        await route.abort();
        return;
      }
      await route.fulfill({ response, body });
    });

    try {
      await page.goto("/");
      await scrollToStack(page);

      await expect
        .poll(() => abortedChunks, { timeout: 5_000 })
        .toBeGreaterThanOrEqual(1);
      await expect(page.locator("canvas")).toHaveCount(0);

      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(
        page.getByRole("img", {
          name: PORTRAIT_NAME,
        }),
      ).toBeVisible();

      await expect
        .poll(() =>
          page
            .locator("h1")
            .evaluate((el) => Number(getComputedStyle(el).opacity)),
        )
        .toBe(1);

      const still = page.locator('img[src*="stack-still"]').first();
      await expect(still).toBeVisible();
      await expect
        .poll(() => still.evaluate((el) => Number(getComputedStyle(el).opacity)))
        .toBe(1);
      await expect
        .poll(() =>
          still.evaluate(
            (el) =>
              (el as HTMLImageElement).complete &&
              (el as HTMLImageElement).naturalWidth > 0,
          ),
        )
        .toBe(true);

      // Confirm the initial page bundle hydrated and stayed interactive after aborting the 3D chunk.
      await page.getByRole("button", { name: "Theme: System" }).click();
      await expect(
        page.getByRole("button", { name: "Theme: Dark" }),
      ).toBeVisible();
    } finally {
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  test("falls back to the still image cleanly when a Stack GLB fails to load", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    let abortedModels = 0;
    await page.route("**/models/*.glb", async (route) => {
      abortedModels += 1;
      await route.abort();
    });

    try {
      await page.goto("/");
      await scrollToStack(page);

      await expect
        .poll(() => abortedModels, { timeout: 5_000 })
        .toBeGreaterThanOrEqual(1);
      await expect(page.locator("canvas")).toHaveCount(0);

      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect
        .poll(() =>
          page
            .locator("h1")
            .evaluate((el) => Number(getComputedStyle(el).opacity)),
        )
        .toBe(1);
      const still = page.locator('img[src*="stack-still"]').first();
      await expect(still).toBeVisible();
      await expect
        .poll(() => still.evaluate((el) => Number(getComputedStyle(el).opacity)))
        .toBe(1);
      await expect
        .poll(() =>
          still.evaluate(
            (el) =>
              (el as HTMLImageElement).complete &&
              (el as HTMLImageElement).naturalWidth > 0,
          ),
        )
        .toBe(true);
      expect(pageErrors).toEqual([]);
    } finally {
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  test("keeps the masthead, copy and credits clear of the portrait across desktop viewports", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop",
      "Desktop poster composition check runs on desktop viewport",
    );

    const errors = trackPageErrors(page);
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);

    const desktopViewports = [
      { width: 1440, height: 900 },
      { width: 1024, height: 768 },
      { width: 1024, height: 900 },
      { width: 1024, height: 1366 },
      { width: 1280, height: 720 },
      { width: 1280, height: 1024 },
      { width: 1600, height: 1080 },
      { width: 1920, height: 1080 },
    ] as const;

    for (const viewport of desktopViewports) {
      await page.setViewportSize(viewport);
      await page.evaluate(
        () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
      );

      const boxes = await page.evaluate(() => {
        const spans = Array.from(
          document.querySelectorAll<HTMLElement>("h1 span"),
        );
        const rangeRect = (el: HTMLElement) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return range.getBoundingClientRect().toJSON() as DOMRect;
        };
        const rect = (selector: string) =>
          document.querySelector(selector)?.getBoundingClientRect().toJSON() as
            | DOMRect
            | undefined;
        const photo = rect(".hero-figure");
        const copy = rect(".hero-copy");
        const credits = rect(".hero-credits");
        const cta = rect('.hero-copy a[href="#work"]');
        if (spans.length < 2 || !photo || !copy || !credits || !cta) {
          return null;
        }
        return {
          meinard: rangeRect(spans[0]!),
          ga: rangeRect(spans[1]!),
          photo,
          copy,
          credits,
          cta,
        };
      });

      const label = `${viewport.width}x${viewport.height}`;
      expect(boxes, label).not.toBeNull();
      const { meinard, ga, photo, copy, credits, cta } = boxes!;

      // Type and copy stay left of the portrait box, so no letter sits behind the head or suit.
      expect(meinard.right, label).toBeLessThanOrEqual(photo.left + 8);
      expect(ga.right, label).toBeLessThanOrEqual(copy.left);
      expect(copy.right, label).toBeLessThanOrEqual(photo.left);
      expect(credits.right, label).toBeLessThanOrEqual(photo.left);
      // "Ga" shares a row with the copy, under "Meinard".
      expect(ga.top, label).toBeGreaterThan((meinard.top + meinard.bottom) / 2);
      expect(copy.top, label).toBeLessThan(ga.bottom);

      // The credits rule sits close under the buttons and ends at the portrait's base, on the hero rule.
      expect(credits.top - cta.bottom, label).toBeLessThanOrEqual(96);
      expect(Math.abs(credits.bottom - photo.bottom), label).toBeLessThanOrEqual(2);
    }

    expect(errors).toEqual([]);
  });
});
