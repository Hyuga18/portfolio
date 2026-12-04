import { afterEach, describe, expect, it, vi } from "vitest";
import * as projectsModule from "@/content/projects";
import { SITE_URL } from "@/lib/site";
import robots from "./robots";
import sitemap from "./sitemap";

describe("SEO routes (sitemap and robots)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("includes published case studies and excludes non-case-study projects in production", () => {
    vi.stubEnv("NODE_ENV", "production");

    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);

    for (const url of urls) {
      expect(url.startsWith(SITE_URL)).toBe(true);
    }
    expect(urls).toEqual([
      SITE_URL,
      `${SITE_URL}/work/aniugnay`,
      `${SITE_URL}/work/brewscout`,
    ]);
    expect(urls).not.toContain(`${SITE_URL}/work/csc-live`);
  });

  it("omits draft case studies when listProjects filters them out in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.spyOn(projectsModule, "listProjects").mockReturnValue(
      projectsModule.PROJECTS.filter((project) => !project.caseStudy),
    );

    const urls = sitemap().map((entry) => entry.url);

    expect(urls).toEqual([SITE_URL]);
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
