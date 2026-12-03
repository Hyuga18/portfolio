import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
}));

vi.mock("@/content/work/aniugnay.mdx", () => ({
  default: function AniUgnayMdxStub() {
    return (
      <>
        <h2>The problem</h2>
        <p>Direct agricultural trading in Cavite.</p>
        <h2>What I built</h2>
        <p>Marketplace and admin workflows.</p>
        <h2>The hardest part</h2>
        <p>Keeping mock and database modes aligned.</p>
        <h2>What I&apos;d do next</h2>
        <p>Complete pilot testing.</p>
      </>
    );
  },
}));

vi.mock("@/content/work/brewscout.mdx", () => ({
  default: function BrewscoutMdxStub() {
    return (
      <>
        <h2>The problem</h2>
        <p>Missing structured café details.</p>
        <h2>What I built</h2>
        <p>Spatial directory for 50 Cavite cafés.</p>
        <h2>The hardest part</h2>
        <p>Fast Manila-timezone opening hours.</p>
        <h2>What I&apos;d do next</h2>
        <p>Expand verified coverage.</p>
      </>
    );
  },
}));

import CaseStudyPage, {
  generateMetadata,
  generateStaticParams,
} from "./page";

describe("case study page (/work/[slug])", () => {
  afterEach(() => {
    cleanup();
    notFoundMock.mockClear();
    vi.unstubAllEnvs();
  });

  it("returns published case-study slugs in dev and a non-empty placeholder in prod when all are drafts", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(generateStaticParams()).toEqual([
      { slug: "aniugnay" },
      { slug: "brewscout" },
    ]);

    vi.stubEnv("NODE_ENV", "production");
    const prodParams = generateStaticParams();
    expect(prodParams.length).toBeGreaterThan(0);
    expect(prodParams).not.toContainEqual({ slug: "aniugnay" });
    expect(prodParams).not.toContainEqual({ slug: "brewscout" });
    expect(prodParams).not.toContainEqual({ slug: "csc-live" });
  });

  it("generates project metadata in dev and empty metadata for hidden or invalid slugs", async () => {
    vi.stubEnv("NODE_ENV", "development");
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

    expect(
      await generateMetadata({ params: Promise.resolve({ slug: "csc-live" }) }),
    ).toEqual({});
    expect(
      await generateMetadata({
        params: Promise.resolve({ slug: "does-not-exist" }),
      }),
    ).toEqual({});

    vi.stubEnv("NODE_ENV", "production");
    expect(
      await generateMetadata({ params: Promise.resolve({ slug: "aniugnay" }) }),
    ).toEqual({});
  });

  it("calls notFound for draft case studies in production, non-case-study projects, and unknown slugs", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await expect(
      CaseStudyPage({ params: Promise.resolve({ slug: "aniugnay" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(
      CaseStudyPage({ params: Promise.resolve({ slug: "brewscout" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(
      CaseStudyPage({ params: Promise.resolve({ slug: "__placeholder__" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    vi.stubEnv("NODE_ENV", "development");
    await expect(
      CaseStudyPage({ params: Promise.resolve({ slug: "csc-live" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(
      CaseStudyPage({ params: Promise.resolve({ slug: "does-not-exist" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalledTimes(5);
  });

  it("renders AniUgnay with title, stack mark, screenshot, facts, MDX headings, and next project link in dev", async () => {
    vi.stubEnv("NODE_ENV", "development");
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
    expect(screen.getByText("2026 (in progress)")).toBeDefined();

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
    expect(liveLink.getAttribute("href")).toBe("https://aniugnay.vercel.app");
    expect(liveLink.getAttribute("rel")).toContain("noopener");

    expect(screen.queryByRole("link", { name: "View source" })).toBeNull();

    const nextLink = screen.getByRole("link", { name: /Brewscout/i });
    expect(nextLink.getAttribute("href")).toBe("/work/brewscout");
  });

  it("renders Brewscout with its public GitHub link and wraps next project to AniUgnay", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const element = await CaseStudyPage({
      params: Promise.resolve({ slug: "brewscout" }),
    });
    render(element);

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
  });
});
