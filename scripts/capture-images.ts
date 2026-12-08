import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import { OPENING_KEY } from "../components/stack/capability";
import { PROJECTS, isCaseStudy } from "../content/projects";

const BASE_URL = (
  process.env.CAPTURE_BASE_URL ?? "http://localhost:3100"
).replace(/\/+$/, "");
const ROOT = process.cwd();

const WORK_VIEWPORTS: Record<string, { width: number; height: number }> = {
  brewscout: { width: 1264, height: 790 },
};

const WORK_TARGETS = PROJECTS.filter(isCaseStudy).flatMap((project) =>
  project.live
    ? [
        {
          name: project.slug,
          url: project.live,
          viewport: WORK_VIEWPORTS[project.slug] ?? {
            width: 1440,
            height: 900,
          },
          outPath: path.join(
            ROOT,
            "public",
            project.screenshot.src.replace(/^\/+/, ""),
          ),
        },
      ]
    : [],
);

async function main() {
  const args = new Set(process.argv.slice(2));
  const stillsOnly = args.has("--stills-only");
  const captureWork = args.has("--work");

  await mkdir(path.join(ROOT, "public"), { recursive: true });
  await mkdir(path.join(ROOT, "public/work"), { recursive: true });

  const browser = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader"],
  });

  try {
    for (const theme of ["light", "dark"] as const) {
      const context = await browser.newContext({
        viewport: { width: 1200, height: 900 },
        colorScheme: theme,
      });
      const page = await context.newPage();
      await page.goto(`${BASE_URL}/dev/stack-still?theme=${theme}`, {
        waitUntil: "networkidle",
      });
      await page.waitForSelector('[data-stack-still-ready="true"]', {
        timeout: 15_000,
      });
      await page.addStyleTag({
        content: "nextjs-portal { display: none !important; }",
      });
      await page.waitForTimeout(300);

      const outPath = path.join(ROOT, `public/stack-still-${theme}.png`);
      await page
        .locator("canvas")
        .screenshot({ path: outPath, omitBackground: true });
      console.log(`Captured ${outPath}`);
      await context.close();
    }

    if (!stillsOnly) {
      const ogContext = await browser.newContext({
        viewport: { width: 1200, height: 630 },
        colorScheme: "light",
      });
      await ogContext.addInitScript((openingKey) => {
        try {
          window.sessionStorage.setItem(openingKey, "1");
        } catch {
          // ignore storage restrictions
        }
      }, OPENING_KEY);
      const ogPage = await ogContext.newPage();
      await ogPage.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
      await ogPage.addStyleTag({
        content: "nextjs-portal { display: none !important; }",
      });
      await ogPage.evaluate(() => document.fonts.ready);
      await ogPage.waitForTimeout(500);

      const ogPath = path.join(ROOT, "app/opengraph-image.png");
      await ogPage.screenshot({ path: ogPath });
      console.log(`Captured ${ogPath}`);
      await ogContext.close();
    }

    if (captureWork) {
      for (const target of WORK_TARGETS) {
        const workContext = await browser.newContext({
          viewport: target.viewport,
          colorScheme: "light",
        });
        const workPage = await workContext.newPage();
        await workPage.goto(target.url, { waitUntil: "networkidle" });
        await workPage.evaluate(() => document.fonts.ready);
        await workPage.waitForTimeout(400);
        await workPage.screenshot({
          path: target.outPath,
          type: "jpeg",
          quality: 80,
        });
        console.log(`Captured ${target.outPath}`);
        await workContext.close();
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
