import type { MDXComponents } from "mdx/types";
import type { ElementType } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
}));

vi.mock("@/content/work/aniugnay.mdx", () => ({
  default: function AniUgnayMdxStub({
    components,
  }: {
    components?: MDXComponents;
  }) {
    const H2 = (components?.h2 ?? "h2") as ElementType;
    const P = (components?.p ?? "p") as ElementType;
    return (
      <>
        <H2>The problem</H2>
        <P>Direct agricultural trading in Cavite.</P>
        <H2>What I built</H2>
        <P>Marketplace and admin workflows.</P>
        <H2>The hardest part</H2>
        <P>Keeping mock and database modes aligned.</P>
        <H2>What I&apos;d do next</H2>
        <P>Complete pilot testing.</P>
      </>
    );
  },
}));

vi.mock("@/content/work/brewscout.mdx", () => ({
  default: function BrewscoutMdxStub({
    components,
  }: {
    components?: MDXComponents;
  }) {
    const H2 = (components?.h2 ?? "h2") as ElementType;
    const P = (components?.p ?? "p") as ElementType;
    return (
      <>
        <H2>The problem</H2>
        <P>Missing structured café details.</P>
        <H2>What I built</H2>
        <P>Spatial directory for 50 Cavite cafés.</P>
        <H2>The hardest part</H2>
        <P>Fast Manila-timezone opening hours.</P>
        <H2>What I&apos;d do next</H2>
        <P>Expand verified coverage.</P>
      </>
    );
  },
}));

import * as projectsModule from "@/content/projects";
import CaseStudyPage, {
  generateMetadata,
  generateStaticParams,
} from "./page";

describe("case study page (/work/[slug])", () => {
  afterEach(() => {
    cleanup();
    notFoundMock.mockClear();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("returns published case-study slugs in prod and dev, and falls back to a placeholder when none are published", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(generateStaticParams()).toEqual([
      { slug: "aniugnay" },
      { slug: "brewscout" },
    ]);

    vi.stubEnv("NODE_ENV", "production");
    expect(generateStaticParams()).toEqual([
      { slug: "aniugnay" },
      { slug: "brewscout" },
    ]);

    vi.spyOn(projectsModule, "listProjects").mockReturnValue(
      projectsModule.PROJECTS.filter((project) => !project.caseStudy),
    );
    const emptyParams = generateStaticParams();
    expect(emptyParams).toEqual([{ slug: "__placeholder__" }]);
  });

  it("generates project metadata for published slugs in prod and empty metadata for hidden or invalid slugs", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const aniugnayMeta = await generateMetadata({
      params: Promise.resolve({ slug: "aniugnay" }),
    });
    expect(aniugnayMeta.title).toBe("AniUgnay · Meinard Ga");
    expect(aniugnayMeta.description).toContain("Farm-to-buyer marketplace");
    expect(aniugnayMeta.alternates).toEqual({ canonical: "/work/aniugnay" });
    expect(aniugnayMeta.openGraph).toMatchObject({
      type: "article",
      locale: "en_US",
      siteName: "Meinard Ga",
      url: "/work/aniugnay",
      title: "AniUgnay · Meinard Ga",
      images: [
        {
          url: "/work/aniugnay.jpg",
          width: 1440,
          height: 900,
        },
      ],
    });
    expect(aniugnayMeta.twitter).toMatchObject({
      card: "summary_large_image",
      title: "AniUgnay · Meinard Ga",
      images: [
        {
          url: "/work/aniugnay.jpg",
          width: 1440,
          height: 900,
        },
      ],
    });

    const brewscoutMeta = await generateMetadata({
      params: Promise.resolve({ slug: "brewscout" }),
    });
    expect(brewscoutMeta.openGraph).toMatchObject({
      images: [
        {
          url: "/work/brewscout.jpg",
          width: 1264,
          height: 790,
        },
      ],
    });

    expect(
      await generateMetadata({ params: Promise.resolve({ slug: "csc-live" }) }),
    ).toEqual({});
    expect(
      await generateMetadata({
        params: Promise.resolve({ slug: "does-not-exist" }),
      }),
    ).toEqual({});
    expect(
      await generateMetadata({
        params: Promise.resolve({ slug: "__placeholder__" }),
      }),
    ).toEqual({});
  });

  it("calls notFound for non-case-study projects, placeholder, unknown, and draft-hidden slugs", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await expect(
      CaseStudyPage({ params: Promise.resolve({ slug: "__placeholder__" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(
      CaseStudyPage({ params: Promise.resolve({ slug: "csc-live" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(
      CaseStudyPage({ params: Promise.resolve({ slug: "does-not-exist" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    vi.spyOn(projectsModule, "getProject").mockReturnValue(undefined);
    await expect(
      CaseStudyPage({ params: Promise.resolve({ slug: "aniugnay" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalledTimes(4);
  });

  it("renders AniUgnay with title, stack mark, screenshot, facts, MDX headings, and next project link in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const element = await CaseStudyPage({
      params: Promise.resolve({ slug: "aniugnay" }),
    });
    const { container } = render(element);

    expect(
      screen.getByRole("heading", { level: 1, name: "AniUgnay" }),
    ).toBeDefined();
    expect(container.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    expect(
      screen.getByRole("img", { name: /AniUgnay farm-to-buyer marketplace/i }),
    ).toBeDefined();
    expect(screen.getByText("Lead developer and team lead")).toBeDefined();
    expect(screen.getByText("Four-student capstone")).toBeDefined();
    expect(
      screen.getByText("Next.js, React, TypeScript, Supabase, Tailwind CSS"),
    ).toBeDefined();
    expect(screen.getByText("2026 – present")).toBeDefined();

    for (const heading of [
      "The problem",
      "What I built",
      "The hardest part",
      "What I'd do next",
    ]) {
      expect(
        screen.getByRole("heading", { level: 2, name: heading }),
      ).toBeDefined();
    }

    const liveLink = screen.getByRole("link", { name: "Open the live site" });
    expect(liveLink.getAttribute("href")).toBe("https://aniugnay.me");
    expect(liveLink.getAttribute("rel")).toContain("noopener");

    expect(screen.queryByRole("link", { name: "View source" })).toBeNull();

    const nextLink = screen.getByRole("link", { name: /Brewscout/i });
    expect(nextLink.getAttribute("href")).toBe("/work/brewscout");

    const sectionNav = screen.getByRole("navigation", {
      name: "Case study sections",
    });
    const sectionHrefs = Array.from(sectionNav.querySelectorAll("a")).map((a) =>
      a.getAttribute("href"),
    );
    expect(sectionHrefs).toEqual([
      "#aniugnay-the-problem",
      "#aniugnay-what-i-built",
      "#aniugnay-the-hardest-part",
      "#aniugnay-what-id-do-next",
    ]);
    for (const href of sectionHrefs) {
      expect(container.querySelector(`h2#${href!.slice(1)}`)).not.toBeNull();
    }
  });

  it("renders Brewscout with its public GitHub link and wraps next project to AniUgnay in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const element = await CaseStudyPage({
      params: Promise.resolve({ slug: "brewscout" }),
    });
    const { container } = render(element);

    expect(
      screen.getByRole("heading", { level: 1, name: "Brewscout" }),
    ).toBeDefined();

    const repoLink = screen.getByRole("link", { name: "View source" });
    expect(repoLink.getAttribute("href")).toBe(
      "https://github.com/Hyuga18/Brewscout",
    );
    expect(repoLink.getAttribute("rel")).toContain("noopener");

    const nextLink = screen.getByRole("link", { name: /AniUgnay/i });
    expect(nextLink.getAttribute("href")).toBe("/work/aniugnay");

    const sectionNav = screen.getByRole("navigation", {
      name: "Case study sections",
    });
    const sectionLinks = Array.from(sectionNav.querySelectorAll("a"));
    expect(sectionLinks).toHaveLength(4);
    for (const link of sectionLinks) {
      const href = link.getAttribute("href");
      expect(href).toMatch(/^#brewscout-/);
      expect(container.querySelector(`h2#${href!.slice(1)}`)).not.toBeNull();
    }
  });
});
