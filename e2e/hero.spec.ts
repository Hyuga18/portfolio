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

  test("gives the 3D Stack the opening spotlight before raising the portrait", async ({
    page,
  }) => {
    const errors = trackPageErrors(page);
    let releaseModels: () => void = () => {};
    const modelsGate = new Promise<void>((resolve) => {
      releaseModels = resolve;
    });

    await page.route("**/models/*.glb", async (route) => {
      await modelsGate;
      await route.continue();
    });

    try {
      await page.goto("/", { waitUntil: "domcontentloaded" });

      const photo = page.locator("[data-opening-photo]");
      const heading = page.locator("h1");
      const still = page.locator("[data-opening-still]");

      // Before the 3D models arrive, the poster heading and intro copy stay readable at t = 0
      // while the portrait and fallback still stay hidden (no instant photo flash).
      await expect(page.locator("html")).toHaveAttribute(
        "data-opening",
        "active",
      );
      expect(
        await photo.evaluate((el) => Number(getComputedStyle(el).opacity)),
      ).toBe(0);
      expect(
        await heading.evaluate((el) => Number(getComputedStyle(el).opacity)),
      ).toBe(1);
      expect(
        await still.evaluate((el) => Number(getComputedStyle(el).opacity)),
      ).toBe(0);
      await expect(
        page.getByText("React and Next.js in front, NestJS and Postgres behind."),
      ).toBeVisible();

      releaseModels();

      // Wait at animation-frame cadence for the live 3D canvas to reach effective opacity 1,
      // then sample the portrait opacity atomically on the same frame so fast mobile timelines never flake.
      const revealHandle = await page.waitForFunction(
        () => {
          const canvas = document.querySelector<HTMLCanvasElement>(
            'canvas[role="img"][aria-label="The Stack: three layers, interface on top, API in the middle, data at the base."]',
          );
          if (!canvas) return null;
          let opacity = 1;
          let current: Element | null = canvas;
          while (current) {
            opacity *= Number(getComputedStyle(current).opacity);
            current = current.parentElement;
          }
          if (opacity !== 1) return null;
          const photoEl = document.querySelector<HTMLElement>(
            "[data-opening-photo]",
          );
          return {
            photoOpacity: photoEl
              ? Number(getComputedStyle(photoEl).opacity)
              : 1,
          };
        },
        null,
        { polling: "raf", timeout: 8_000 },
      );

      // Right as the live 3D Stack reveals, the portrait is still waiting so the Stack owns the spotlight.
      const revealValue = await revealHandle.jsonValue();
      expect(revealValue).not.toBeNull();
      expect(revealValue!.photoOpacity).toBeLessThan(0.5);

      // Once the opening finishes, the portrait and heading settle at full opacity and data-opening clears.
      await expect
        .poll(
          () => photo.evaluate((el) => Number(getComputedStyle(el).opacity)),
          { timeout: 5_000 },
        )
        .toBe(1);
      await expect
        .poll(
          () => heading.evaluate((el) => Number(getComputedStyle(el).opacity)),
          { timeout: 2_000 },
        )
        .toBe(1);
      await expect(page.locator("html")).not.toHaveAttribute("data-opening");
      expect(errors).toEqual([]);
    } finally {
      releaseModels();
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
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

      await expect(page.locator("html")).not.toHaveAttribute("data-opening");
      await expect
        .poll(() =>
          page
            .locator("h1")
            .evaluate((el) => Number(getComputedStyle(el).opacity)),
        )
        .toBe(1);
      await expect
        .poll(() =>
          page
            .locator("[data-opening-photo]")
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

      await expect
        .poll(() => abortedModels, { timeout: 5_000 })
        .toBeGreaterThanOrEqual(1);
      await expect(page.locator("canvas")).toHaveCount(0);

      await expect(page.locator("html")).not.toHaveAttribute("data-opening");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect
        .poll(() =>
          page
            .locator("h1")
            .evaluate((el) => Number(getComputedStyle(el).opacity)),
        )
        .toBe(1);
      await expect
        .poll(() =>
          page
            .locator("[data-opening-photo]")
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

  test("skips opening on key press within 300ms and does not replay on reload", async ({
    page,
  }) => {
    const errors = trackPageErrors(page);
    await page.goto("/");

    await page.keyboard.press("Escape");
    await expect(page.locator("html")).not.toHaveAttribute("data-opening", {
      timeout: 300,
    });
    await expect
      .poll(
        () =>
          page
            .locator("[data-opening-photo]")
            .evaluate((el) => Number(getComputedStyle(el).opacity)),
        { timeout: 300 },
      )
      .toBe(1);

    const stored = await page.evaluate(() =>
      window.sessionStorage.getItem("opening"),
    );
    expect(stored).toBe("1");

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector("[data-opening-photo]");
    const opacityRightAfterReload = await page
      .locator("[data-opening-photo]")
      .evaluate((el) => Number(getComputedStyle(el).opacity));
    expect(opacityRightAfterReload).toBe(1);

    expect(errors).toEqual([]);
  });

  test("keeps the masthead, copy and credits clear of the portrait, with the Stack behind the shoulders, across desktop viewports", async ({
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
        const stack = rect(".hero-stack-box");
        const photo = rect("[data-opening-photo]");
        const copy = rect(".hero-copy");
        const credits = rect(".hero-credits");
        const cta = rect('.hero-copy a[href="#work"]');
        if (spans.length < 2 || !stack || !photo || !copy || !credits || !cta) {
          return null;
        }
        return {
          meinard: rangeRect(spans[0]!),
          ga: rangeRect(spans[1]!),
          stack,
          photo,
          copy,
          credits,
          cta,
        };
      });

      const label = `${viewport.width}x${viewport.height}`;
      expect(boxes, label).not.toBeNull();
      const { meinard, ga, stack, photo, copy, credits, cta } = boxes!;

      // Type and copy stay left of the portrait box, so no letter sits behind the head or suit.
      expect(meinard.right, label).toBeLessThanOrEqual(photo.left + 8);
      expect(ga.right, label).toBeLessThanOrEqual(copy.left);
      expect(copy.right, label).toBeLessThanOrEqual(photo.left);
      expect(credits.right, label).toBeLessThanOrEqual(photo.left);
      // "Ga" shares a row with the copy, under "Meinard".
      expect(ga.top, label).toBeGreaterThan((meinard.top + meinard.bottom) / 2);
      expect(copy.top, label).toBeLessThan(ga.bottom);

      // The Stack is centred behind the portrait and starts above its middle, so the top layer reads at the shoulders.
      const stackCenterX = (stack.left + stack.right) / 2;
      const photoCenterX = (photo.left + photo.right) / 2;
      expect(Math.abs(stackCenterX - photoCenterX), label).toBeLessThan(4);
      expect(stack.top, label).toBeLessThan((photo.top + photo.bottom) / 2);
      expect((stack.top + stack.bottom) / 2, label).toBeLessThan(
        photo.top + photo.height * 0.7,
      );

      // The credits rule sits close under the buttons and lines up with the portrait's base.
      expect(credits.top - cta.bottom, label).toBeLessThanOrEqual(96);
      expect(Math.abs(credits.bottom - photo.bottom), label).toBeLessThanOrEqual(2);
    }

    expect(errors).toEqual([]);
  });
});
