import { afterEach, describe, expect, it, vi } from "vitest";
import { SITE_URL } from "@/lib/site";
import robots from "./robots";
import sitemap from "./sitemap";

describe("SEO routes (sitemap and robots)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("omits draft and non-case-study routes from sitemap in production", () => {
    vi.stubEnv("NODE_ENV", "production");

    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls.length).toBeGreaterThanOrEqual(1);
    for (const url of urls) {
      expect(url.startsWith(SITE_URL)).toBe(true);
    }
    expect(urls).toContain(SITE_URL);
    expect(urls).not.toContain(`${SITE_URL}/work/aniugnay`);
    expect(urls).not.toContain(`${SITE_URL}/work/brewscout`);
    expect(urls).not.toContain(`${SITE_URL}/work/csc-live`);
  });

  it("includes case-study routes in development while excluding non-case-study projects", () => {
    vi.stubEnv("NODE_ENV", "development");

    const urls = sitemap().map((entry) => entry.url);

    for (const url of urls) {
      expect(url.startsWith(SITE_URL)).toBe(true);
    }
    expect(urls).toEqual([
      SITE_URL,
      `${SITE_URL}/work/aniugnay`,
      `${SITE_URL}/work/brewscout`,
    ]);
  });

  it("allows crawling and points robots.txt at SITE_URL/sitemap.xml", () => {
    const config = robots();
    expect(config.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    expect(config.rules).toEqual({
      userAgent: "*",
      allow: "/",
    });
  });
});
