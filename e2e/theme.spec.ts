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

test.describe("dark system colorScheme", () => {
  test.use({ colorScheme: "dark" });

  test("sets html[data-theme] to dark on first domcontentloaded", async ({
    page,
  }) => {
    const errors = trackPageErrors(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const { theme, hasJs } = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      hasJs: document.documentElement.classList.contains("js"),
    }));

    expect(theme).toBe("dark");
    expect(hasJs).toBe(true);
    expect(errors).toEqual([]);
  });

  test("persists Light across reload even under a dark system scheme", async ({
    page,
  }) => {
    const errors = trackPageErrors(page);
    await page.goto("/");

    const toggle = page.getByRole("button", { name: "Theme: System" });
    await expect(toggle).toBeVisible();

    await toggle.click();
    await expect(
      page.getByRole("button", { name: "Theme: Light" }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await page.reload({ waitUntil: "domcontentloaded" });
    const themeAtReloadDcl = await page.evaluate(
      () => document.documentElement.dataset.theme,
    );
    expect(themeAtReloadDcl).toBe("light");
    await expect(
      page.getByRole("button", { name: "Theme: Light" }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe("light system colorScheme", () => {
  test.use({ colorScheme: "light" });

  test("toggle is reachable by Tab and cycles on Enter", async ({ page }) => {
    const errors = trackPageErrors(page);
    await page.goto("/");

    const toggle = page.getByRole("button", { name: "Theme: System" });
    await expect(toggle).toBeVisible();

    for (let i = 0; i < 10; i += 1) {
      await page.keyboard.press("Tab");
      if (await toggle.evaluate((el) => el === document.activeElement)) {
        break;
      }
    }
    await expect(toggle).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("button", { name: "Theme: Dark" }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("button", { name: "Theme: Light" }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("button", { name: "Theme: System" }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    expect(errors).toEqual([]);
  });

  test("follows mid-visit system theme changes when set to System", async ({
    page,
  }) => {
    const errors = trackPageErrors(page);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(errors).toEqual([]);
  });

  test("loads Schibsted Grotesk and applies light tokens", async ({ page }) => {
    const errors = trackPageErrors(page);
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);

    const result = await page.evaluate(() => {
      const body = getComputedStyle(document.body);
      const loadedSchibsted = Array.from(document.fonts).some(
        (font) =>
          font.family.includes("Schibsted Grotesk") &&
          font.status === "loaded",
      );
      return {
        fontFamily: body.fontFamily,
        backgroundColor: body.backgroundColor,
        color: body.color,
        loadedSchibsted,
      };
    });

    expect(result.fontFamily).toContain("Schibsted Grotesk");
    expect(result.loadedSchibsted).toBe(true);
    expect(result.backgroundColor).toBe("rgb(222, 218, 211)");
    expect(result.color).toBe("rgb(10, 10, 10)");
    expect(errors).toEqual([]);
  });
});
