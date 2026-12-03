import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PERSON, SITE_URL, resolveSiteUrl } from "@/lib/site";
import {
  PROJECTS,
  getProject,
  listProjects,
  nextProject,
} from "@/content/projects";

describe("site and project data", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("resolves SITE_URL with fallback, trailing-slash stripping, and validation", () => {
    expect(resolveSiteUrl(undefined)).toBe(
      "https://portfolio-hyuga18.vercel.app",
    );
    expect(resolveSiteUrl("   ")).toBe("https://portfolio-hyuga18.vercel.app");
    expect(resolveSiteUrl("https://meinard.dev///")).toBe(
      "https://meinard.dev",
    );
    expect(() => resolveSiteUrl("meinard.dev")).toThrow();
    expect(() => resolveSiteUrl("https://")).toThrow();
    expect(() => resolveSiteUrl("javascript:alert(1)")).toThrow();
    expect(SITE_URL).toBe(resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL));
  });

  it("exposes expected PERSON metadata", () => {
    expect(PERSON).toEqual({
      name: "Meinard Ga",
      role: "Full-stack developer",
      availability: "Available full-time from April 2027",
      email: "jobga1234@gmail.com",
      linkedin: "https://www.linkedin.com/in/meinard-ga-5629a3387",
      github: "https://github.com/Hyuga18",
      cvPath: "/Meinard_Ga_Resume.pdf",
    });
  });

  it("lists projects in the expected order and filters draft case studies when includeDrafts is false", () => {
    expect(PROJECTS.map((project) => project.slug)).toEqual([
      "aniugnay",
      "brewscout",
      "csc-live",
    ]);

    const published = listProjects({ includeDrafts: false });
    expect(
      published.some((project) => project.draft && project.caseStudy),
    ).toBe(false);
    expect(published.map((project) => project.slug)).toEqual(["csc-live"]);

    const all = listProjects({ includeDrafts: true });
    expect(all.map((project) => project.slug)).toEqual([
      "aniugnay",
      "brewscout",
      "csc-live",
    ]);
  });

  it("defaults includeDrafts based on NODE_ENV", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(listProjects().map((project) => project.slug)).toEqual(["csc-live"]);
    expect(getProject("aniugnay")).toBeUndefined();

    vi.stubEnv("NODE_ENV", "development");
    expect(listProjects().map((project) => project.slug)).toEqual([
      "aniugnay",
      "brewscout",
      "csc-live",
    ]);
    expect(getProject("aniugnay")?.live).toBe("https://aniugnay.vercel.app");
  });

  it("looks up projects by slug with draft filtering", () => {
    expect(getProject("aniugnay", { includeDrafts: false })).toBeUndefined();
    expect(getProject("brewscout", { includeDrafts: false })).toBeUndefined();
    expect(getProject("does-not-exist", { includeDrafts: true })).toBeUndefined();

    const aniugnay = getProject("aniugnay", { includeDrafts: true });
    expect(aniugnay?.live).toBe("https://aniugnay.vercel.app");
    expect(aniugnay?.repo).toBeUndefined();
    expect(aniugnay?.screenshot.src).toBe("/work/aniugnay.jpg");

    const brewscout = getProject("brewscout", { includeDrafts: true });
    expect(brewscout?.live).toBe("https://brewscout-hyuga.vercel.app");
    expect(brewscout?.repo).toBe("https://github.com/Hyuga18/Brewscout");
    expect(brewscout?.screenshot.src).toBe("/work/brewscout.jpg");

    const cscLive = getProject("csc-live", { includeDrafts: false });
    expect(cscLive?.caseStudy).toBe(false);
    expect(cscLive?.live).toBe("");
    expect(cscLive?.screenshot.src).toBe("/work/csc-live.jpg");
  });

  it("wraps nextProject across visible case studies only", () => {
    expect(nextProject("aniugnay", { includeDrafts: true })?.slug).toBe(
      "brewscout",
    );
    expect(nextProject("brewscout", { includeDrafts: true })?.slug).toBe(
      "aniugnay",
    );
    expect(nextProject("csc-live", { includeDrafts: true })).toBeUndefined();
    expect(nextProject("aniugnay", { includeDrafts: false })).toBeUndefined();
    expect(nextProject("missing", { includeDrafts: true })).toBeUndefined();
  });

  it("never exposes a phone number anywhere in PROJECTS or PERSON", () => {
    const serialized = JSON.stringify({ PERSON, PROJECTS });
    expect(serialized).not.toContain("976");
    expect(serialized).not.toMatch(/(?:\+63|0)[\s-]*9\d{2}/);
  });

  it("has committed screenshot files in public/ for every case-study project", () => {
    for (const project of PROJECTS.filter((item) => item.caseStudy)) {
      const filePath = path.join(
        process.cwd(),
        "public",
        project.screenshot.src.replace(/^\/+/, ""),
      );
      expect(existsSync(filePath)).toBe(true);
    }
  });

  it("has committed portrait, rim mask, Stack stills, OG image, and CV assets", () => {
    for (const asset of [
      "me.png",
      "me-rim.png",
      "me-portrait.jpg",
      "stack-still-light.png",
      "stack-still-dark.png",
      PERSON.cvPath.replace(/^\/+/, ""),
    ]) {
      expect(existsSync(path.join(process.cwd(), "public", asset))).toBe(true);
    }
    expect(existsSync(path.join(process.cwd(), "app/opengraph-image.png"))).toBe(
      true,
    );
  });

  it("has committed MDX files with the four required headings and no phone number for every case study", () => {
    for (const project of PROJECTS.filter((item) => item.caseStudy)) {
      const mdxPath = path.join(
        process.cwd(),
        "content/work",
        `${project.slug}.mdx`,
      );
      expect(existsSync(mdxPath)).toBe(true);
      const source = readFileSync(mdxPath, "utf8");
      expect(source).toContain("## The problem");
      expect(source).toContain("## What I built");
      expect(source).toContain("## The hardest part");
      expect(source).toContain("## What I'd do next");
      expect(source).not.toContain("976");
    }
  });
});
