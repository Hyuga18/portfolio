import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Experience } from "./Experience";

describe("Experience", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders Tito Solutions metrics and all three products in a compact 3-column desktop grid", () => {
    const { container } = render(<Experience />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Experience" }),
    ).toBeDefined();
    expect(
      screen.getByText(
        "Software Developer Intern, Tito Solutions · August 2026 – present",
      ),
    ).toBeDefined();

    for (const metric of ["290+", "100+", "4s → 0", "~50×"]) {
      expect(screen.getByText(metric)).toBeDefined();
    }

    for (const name of ["Ticketo", "T201 HRIS", "Tito Awards"]) {
      expect(screen.getByRole("heading", { level: 3, name })).toBeDefined();
    }

    const images = screen.getAllByRole("img");
    expect(images).toHaveLength(3);

    const grid = container.querySelector(".lg\\:grid-cols-3");
    expect(grid).not.toBeNull();
    const articles = Array.from(grid?.querySelectorAll("article") ?? []);
    expect(articles).toHaveLength(3);
    for (const article of articles) {
      const paragraphs = article.querySelectorAll("p");
      expect(paragraphs[1]?.className).toContain("max-w-prose");
    }
  });
});
