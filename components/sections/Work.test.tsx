import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import * as projectsModule from "@/content/projects";
import { Work } from "./Work";

describe("Work section", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("renders published featured projects with screenshots, case-study links, and safe external links in production", () => {
    vi.stubEnv("NODE_ENV", "production");

    render(<Work />);

    expect(
      screen.getByRole("heading", { level: 3, name: "AniUgnay" }),
    ).toBeDefined();
    expect(
      screen.getByRole("heading", { level: 3, name: "Brewscout" }),
    ).toBeDefined();
    expect(
      screen.getByRole("heading", { level: 3, name: "CSC L.I.V.E." }),
    ).toBeDefined();
    expect(
      screen.getByRole("heading", { level: 3, name: "AI Detector Paper" }),
    ).toBeDefined();

    expect(screen.getAllByRole("img")).toHaveLength(2);

    const caseStudyLinks = screen.getAllByRole("link", {
      name: "Read the case study",
    });
    expect(caseStudyLinks).toHaveLength(2);
    expect(caseStudyLinks[0]?.getAttribute("href")).toBe("/work/aniugnay");
    expect(caseStudyLinks[0]?.getAttribute("aria-describedby")).toBe(
      "project-aniugnay",
    );
    expect(caseStudyLinks[1]?.getAttribute("href")).toBe("/work/brewscout");
    expect(caseStudyLinks[1]?.getAttribute("aria-describedby")).toBe(
      "project-brewscout",
    );

    const liveLinks = screen.getAllByRole("link", {
      name: "Open the live site",
    });
    expect(liveLinks).toHaveLength(2);
    expect(liveLinks[0]?.getAttribute("href")).toBe("https://aniugnay.me");
    expect(liveLinks[1]?.getAttribute("href")).toBe(
      "https://brewscout-hyuga.vercel.app",
    );
    for (const link of liveLinks) {
      expect(link.getAttribute("rel")).toContain("noopener");
      expect(link.getAttribute("aria-describedby")).toMatch(/^project-/);
    }

    const sourceLinks = screen.getAllByRole("link", { name: "View source" });
    expect(
      sourceLinks.map((link) => [
        link.getAttribute("href"),
        link.getAttribute("aria-describedby"),
      ]),
    ).toEqual([
      ["https://github.com/Hyuga18/ai-detector-paper", "project-ai-detector-paper"],
      ["https://github.com/Hyuga18/moonsever", "project-moonsever"],
      ["https://github.com/Hyuga18/vaultboard", "project-vaultboard"],
    ]);
    for (const link of sourceLinks) {
      expect(link.getAttribute("rel")).toContain("noopener");
    }
  });

  it("keeps featured screenshots and live links visible when a case study is hidden as a draft", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.spyOn(projectsModule, "getProject").mockReturnValue(undefined);

    render(<Work />);

    expect(
      screen.getByRole("heading", { level: 3, name: "AniUgnay" }),
    ).toBeDefined();
    expect(
      screen.getByRole("heading", { level: 3, name: "Brewscout" }),
    ).toBeDefined();
    expect(screen.getAllByRole("img")).toHaveLength(2);
    expect(
      screen.queryByRole("link", { name: "Read the case study" }),
    ).toBeNull();
    expect(
      screen.getAllByRole("link", { name: "Open the live site" }),
    ).toHaveLength(2);
    expect(
      screen.getByRole("heading", { level: 3, name: "CSC L.I.V.E." }),
    ).toBeDefined();
    expect(
      screen.getByRole("heading", { level: 3, name: "AI Detector Paper" }),
    ).toBeDefined();
  });
});
