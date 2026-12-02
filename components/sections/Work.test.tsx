import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Work } from "./Work";

describe("Work section", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it("renders featured draft case studies in development with accessible links and safe external rel", () => {
    vi.stubEnv("NODE_ENV", "development");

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

    const caseStudyLinks = screen.getAllByRole("link", {
      name: "Read the case study",
    });
    expect(caseStudyLinks).toHaveLength(2);
    expect(caseStudyLinks[0].getAttribute("href")).toBe("/work/aniugnay");
    expect(caseStudyLinks[0].getAttribute("aria-describedby")).toBe(
      "project-aniugnay",
    );
    expect(caseStudyLinks[1].getAttribute("href")).toBe("/work/brewscout");
    expect(caseStudyLinks[1].getAttribute("aria-describedby")).toBe(
      "project-brewscout",
    );

    const liveLinks = screen.getAllByRole("link", {
      name: "Open the live site",
    });
    expect(liveLinks).toHaveLength(2);
    for (const link of liveLinks) {
      expect(link.getAttribute("rel")).toContain("noopener");
      expect(link.getAttribute("aria-describedby")).toMatch(/^project-/);
    }

    // Screenshots do not exist in public/ yet (Task 9), so no broken <img> renders.
    expect(screen.queryAllByRole("img")).toHaveLength(0);
  });

  it("hides draft case studies in production while keeping non-case-study work", () => {
    vi.stubEnv("NODE_ENV", "production");

    render(<Work />);

    expect(
      screen.queryByRole("heading", { level: 3, name: "AniUgnay" }),
    ).toBeNull();
    expect(
      screen.queryByRole("link", { name: "Read the case study" }),
    ).toBeNull();
    expect(
      screen.getByRole("heading", { level: 3, name: "CSC L.I.V.E." }),
    ).toBeDefined();
  });
});
