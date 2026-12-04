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

test.describe("Hero 3D Stack, opening, and still fallback", () => {
  test("shows the still image and no canvas under reduced motion", async ({
    page,
  }) => {
    const errors = trackPageErrors(page);
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await page.goto("/");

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

    const canvas = page.locator(
      'canvas[role="img"][aria-label="The Stack: three layers, interface on top, API in the middle, data at the base."]',
    );
    await expect(canvas).toBeVisible({ timeout: 5_000 });
    expect(errors).toEqual([]);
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

      await expect
        .poll(() => abortedChunks, { timeout: 5_000 })
        .toBeGreaterThanOrEqual(1);
      await expect(page.locator("canvas")).toHaveCount(0);

      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(
        page.getByRole("img", {
          name: "Meinard Ga in a dark suit, looking to the side",
        }),
      ).toBeVisible();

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

      // Confirm the initial page bundle hydrated and stayed interactive after aborting the 3D chunk.
      await page.getByRole("button", { name: "Theme: System" }).click();
      await expect(
        page.getByRole("button", { name: "Theme: Light" }),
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

      await expect
        .poll(() => abortedModels, { timeout: 5_000 })
        .toBeGreaterThanOrEqual(1);
      await expect(page.locator("canvas")).toHaveCount(0);

      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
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
      expect(pageErrors).toEqual([]);
    } finally {
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  test("skips opening on key press within 300ms and does not replay on reload", async ({
    page,
  }) => {
    const errors = trackPageErrors(page);
    await page.goto("/");

    await page.keyboard.press("Escape");
    await expect
      .poll(
        () =>
          page
            .locator("h1")
            .evaluate((el) => Number(getComputedStyle(el).opacity)),
        { timeout: 300 },
      )
      .toBe(1);

    const stored = await page.evaluate(() =>
      window.sessionStorage.getItem("opening"),
    );
    expect(stored).toBe("1");

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector("h1");
    const opacityRightAfterReload = await page
      .locator("h1")
      .evaluate((el) => Number(getComputedStyle(el).opacity));
    expect(opacityRightAfterReload).toBe(1);

    expect(errors).toEqual([]);
  });
});
