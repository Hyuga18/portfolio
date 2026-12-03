import { expect, test } from "@playwright/test";

const NARROW_VIEWPORTS = [
  { name: "320x640", width: 320, height: 640 },
  { name: "390x844", width: 390, height: 844 },
] as const;

const COLOR_SCHEMES = ["light", "dark"] as const;

test.describe("narrow viewports (320px and 390px) in light and dark themes", () => {
  for (const viewport of NARROW_VIEWPORTS) {
    for (const colorScheme of COLOR_SCHEMES) {
      test(`no horizontal overflow, hero name inside frame, and headings <= 2 lines at ${viewport.name} (${colorScheme})`, async ({
        browser,
        baseURL,
      }, testInfo) => {
        test.skip(
          testInfo.project.name !== "mobile",
          "Narrow-viewport checks manage their own viewport sizes",
        );

        const context = await browser.newContext({
          viewport: { width: viewport.width, height: viewport.height },
          colorScheme,
          reducedMotion: "reduce",
        });
        const page = await context.newPage();
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        page.on("console", (msg) => {
          if (msg.type() === "error") {
            errors.push(msg.text());
          }
        });

        try {
          await page.goto(baseURL ?? "/", { waitUntil: "networkidle" });
          await page.evaluate(() => document.fonts.ready);

          await expect(page.locator("html")).toHaveAttribute(
            "data-theme",
            colorScheme,
          );

          const overflow = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
          }));
          expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

          // Measure rendered inline glyph bounds via Range (not just the block container box)
          // so text clipped by hero overflow-clip cannot false-pass.
          const posterBounds = await page.evaluate(() =>
            Array.from(document.querySelectorAll<HTMLElement>("h1 span")).map(
              (span) => {
                const range = document.createRange();
                range.selectNodeContents(span);
                const rect = range.getBoundingClientRect();
                return {
                  text: span.textContent?.trim() ?? "",
                  left: rect.left,
                  right: rect.right,
                  scrollWidth: span.scrollWidth,
                  clientWidth: span.clientWidth,
                  innerWidth: window.innerWidth,
                };
              },
            ),
          );
          expect(posterBounds.length).toBeGreaterThanOrEqual(2);
          for (const span of posterBounds) {
            expect(
              span.left,
              `"${span.text}" overflows left edge at ${viewport.name}`,
            ).toBeGreaterThanOrEqual(-0.5);
            expect(
              span.right,
              `"${span.text}" overflows right edge at ${viewport.name}`,
            ).toBeLessThanOrEqual(span.innerWidth + 0.5);
            expect(
              span.scrollWidth,
              `"${span.text}" overflows its box at ${viewport.name}`,
            ).toBeLessThanOrEqual(span.clientWidth + 0.5);
          }

          // Check every visible h1, h2, h3 fits in two lines or fewer.
          const headingChecks = await page.evaluate(() => {
            const resolveLineHeight = (style: CSSStyleDeclaration): number => {
              const parsed = Number.parseFloat(style.lineHeight);
              if (Number.isFinite(parsed) && parsed > 0) {
                return parsed;
              }
              const fontSize = Number.parseFloat(style.fontSize);
              return Number.isFinite(fontSize) && fontSize > 0
                ? fontSize * 1.2
                : 0;
            };

            const results: Array<{
              tag: string;
              text: string;
              ratio: number;
            }> = [];

            for (const heading of document.querySelectorAll<HTMLElement>(
              "h1, h2, h3",
            )) {
              const style = getComputedStyle(heading);
              if (style.display === "none" || style.visibility === "hidden") {
                continue;
              }

              // Hero h1 intentionally splits "Meinard" (top) and "Ga" (bottom) across the stage;
              // check each span's line count individually rather than the full stage height.
              if (heading.tagName === "H1") {
                const spans = Array.from(
                  heading.querySelectorAll<HTMLElement>("span"),
                );
                if (spans.length > 0) {
                  for (const span of spans) {
                    const spanLh = resolveLineHeight(getComputedStyle(span));
                    const rect = span.getBoundingClientRect();
                    results.push({
                      tag: "H1>SPAN",
                      text: span.textContent?.trim() ?? "",
                      ratio: spanLh > 0 ? rect.height / spanLh : Infinity,
                    });
                  }
                  continue;
                }
              }

              const lineHeight = resolveLineHeight(style);
              const rect = heading.getBoundingClientRect();
              results.push({
                tag: heading.tagName,
                text: heading.textContent?.trim() ?? "",
                ratio: lineHeight > 0 ? rect.height / lineHeight : Infinity,
              });
            }

            return results;
          });

          expect(headingChecks.length).toBeGreaterThanOrEqual(6);
          for (const heading of headingChecks) {
            expect(
              heading.ratio,
              `${heading.tag} "${heading.text}" wrapped past 2 lines (${heading.ratio.toFixed(2)}) at ${viewport.name}`,
            ).toBeLessThanOrEqual(2.05);
          }

          expect(errors).toEqual([]);
        } finally {
          await context.close();
        }
      });
    }
  }
});
