import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PERSON, SITE_URL, resolveSiteUrl } from "@/lib/site";
import {
  PROJECTS,
  getProject,
  isCaseStudy,
  listProjects,
  nextProject,
  type Project,
} from "@/content/projects";

const SAMPLE_WITH_DRAFT: readonly Project[] = [
  ...PROJECTS,
  {
    slug: "t201-draft",
    name: "T201 Draft",
    summary: "Internal draft case study fixture.",
    role: "Developer",
    team: "Team",
    stack: ["Next.js"],
    dates: "2026",
    layers: ["interface", "api", "data"],
    screenshot: {
      src: "/experience/t201.jpg",
      alt: "T201 draft",
      width: 1440,
      height: 900,
    },
    draft: true,
    caseStudy: true,
  },
];

describe("site and project data", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("resolves SITE_URL with fallback, trailing-slash stripping, and validation", () => {
    expect(resolveSiteUrl(undefined)).toBe(
      "https://meinardga.dev",
    );
    expect(resolveSiteUrl("   ")).toBe("https://meinardga.dev");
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
      "ai-detector-paper",
      "moonsever",
      "vaultboard",
    ]);

    const published = listProjects({
      includeDrafts: false,
      projects: SAMPLE_WITH_DRAFT,
    });
    expect(
      published.some((project) => project.draft && project.caseStudy),
    ).toBe(false);
    expect(published.map((project) => project.slug)).toEqual([
      "aniugnay",
      "brewscout",
      "csc-live",
      "ai-detector-paper",
      "moonsever",
      "vaultboard",
    ]);

    const all = listProjects({
      includeDrafts: true,
      projects: SAMPLE_WITH_DRAFT,
    });
    expect(all.map((project) => project.slug)).toEqual([
      "aniugnay",
      "brewscout",
      "csc-live",
      "ai-detector-paper",
      "moonsever",
      "vaultboard",
      "t201-draft",
    ]);
  });

  it("defaults includeDrafts based on NODE_ENV", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(listProjects().map((project) => project.slug)).toEqual([
      "aniugnay",
      "brewscout",
      "csc-live",
      "ai-detector-paper",
      "moonsever",
      "vaultboard",
    ]);
    expect(
      getProject("t201-draft", { projects: SAMPLE_WITH_DRAFT }),
    ).toBeUndefined();
    expect(getProject("aniugnay")?.live).toBe("https://aniugnay.me");

    vi.stubEnv("NODE_ENV", "development");
    expect(
      listProjects({ projects: SAMPLE_WITH_DRAFT }).map(
        (project) => project.slug,
      ),
    ).toEqual([
      "aniugnay",
      "brewscout",
      "csc-live",
      "ai-detector-paper",
      "moonsever",
      "vaultboard",
      "t201-draft",
    ]);
    expect(
      getProject("t201-draft", { projects: SAMPLE_WITH_DRAFT })?.slug,
    ).toBe("t201-draft");
  });

  it("looks up projects by slug with draft filtering", () => {
    expect(
      getProject("t201-draft", {
        includeDrafts: false,
        projects: SAMPLE_WITH_DRAFT,
      }),
    ).toBeUndefined();
    expect(getProject("does-not-exist", { includeDrafts: true })).toBeUndefined();

    const aniugnay = getProject("aniugnay", { includeDrafts: false });
    if (!aniugnay || !isCaseStudy(aniugnay)) throw new Error("aniugnay must be a case study");
    expect(aniugnay?.live).toBe("https://aniugnay.me");
    expect(aniugnay?.dates).toBe("2026 – present");
    expect(aniugnay?.repo).toBeUndefined();
    expect(aniugnay?.screenshot.src).toBe("/work/aniugnay.jpg");
    expect(aniugnay?.screenshot.width).toBe(1440);
    expect(aniugnay?.screenshot.height).toBe(900);

    const brewscout = getProject("brewscout", { includeDrafts: false });
    if (!brewscout || !isCaseStudy(brewscout)) throw new Error("brewscout must be a case study");
    expect(brewscout?.live).toBe("https://brewscout-hyuga.vercel.app");
    expect(brewscout?.repo).toBe("https://github.com/Hyuga18/Brewscout");
    expect(brewscout?.screenshot.src).toBe("/work/brewscout.jpg");
    expect(brewscout?.screenshot.width).toBe(1264);
    expect(brewscout?.screenshot.height).toBe(790);

    const cscLive = getProject("csc-live", { includeDrafts: false });
    expect(cscLive?.caseStudy).toBe(false);
    expect(cscLive?.live).toBeUndefined();
    for (const project of PROJECTS.filter((item) => !item.caseStudy)) {
      expect("screenshot" in project).toBe(false);
    }

    const aiDetector = getProject("ai-detector-paper", { includeDrafts: false });
    expect(aiDetector?.caseStudy).toBe(false);
    expect(aiDetector?.live).toBeUndefined();
    expect(aiDetector?.repo).toBe("https://github.com/Hyuga18/ai-detector-paper");
  });

  it("wraps nextProject across visible case studies only", () => {
    expect(nextProject("aniugnay", { includeDrafts: false })?.slug).toBe(
      "brewscout",
    );
    expect(nextProject("brewscout", { includeDrafts: false })?.slug).toBe(
      "aniugnay",
    );
    expect(
      nextProject("brewscout", {
        includeDrafts: true,
        projects: SAMPLE_WITH_DRAFT,
      })?.slug,
    ).toBe("t201-draft");
    expect(
      nextProject("brewscout", {
        includeDrafts: false,
        projects: SAMPLE_WITH_DRAFT,
      })?.slug,
    ).toBe("aniugnay");
    expect(nextProject("csc-live", { includeDrafts: true })).toBeUndefined();
    expect(
      nextProject("ai-detector-paper", { includeDrafts: true }),
    ).toBeUndefined();
    expect(
      nextProject("t201-draft", {
        includeDrafts: false,
        projects: SAMPLE_WITH_DRAFT,
      }),
    ).toBeUndefined();
    expect(
      nextProject("aniugnay", { projects: [PROJECTS[0]!] }),
    ).toBeUndefined();
    expect(nextProject("missing", { includeDrafts: true })).toBeUndefined();
  });

  it("never exposes a phone number anywhere in PROJECTS or PERSON", () => {
    const serialized = JSON.stringify({ PERSON, PROJECTS });
    expect(serialized).not.toMatch(/(?:\+63|0)[\s.-]*9\d{2}/);
  });

  it("uses strict https URLs for external project links and internal /work/ screenshot paths", () => {
    for (const project of PROJECTS) {
      if (project.live) {
        expect(project.live).toMatch(/^https:\/\/[^\s]+$/);
        expect(new URL(project.live).protocol).toBe("https:");
      }
      if (project.repo) {
        expect(project.repo).toMatch(/^https:\/\/[^\s]+$/);
        expect(new URL(project.repo).protocol).toBe("https:");
      }
      if (isCaseStudy(project)) {
        expect(project.screenshot.src).toMatch(/^\/work\/[a-z0-9-]+\.(?:jpg|png|webp)$/);
      }
    }
  });

  it("has committed screenshot files in public/ for every case-study project", () => {
    for (const project of PROJECTS.filter(isCaseStudy)) {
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
    for (const project of PROJECTS.filter(isCaseStudy)) {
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
      expect(source).not.toMatch(/(?:\+63|0)[\s.-]*9\d{2}/);
    }
  });
});
