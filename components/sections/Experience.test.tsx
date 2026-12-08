import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Experience } from "./Experience";

describe("Experience", () => {
  afterEach(() => {
    cleanup();
  });

  it("puts the reach numbers in one intro sentence, leads with Ticketo and its figures, and pairs T201 HRIS with Tito Awards", () => {
    const { container } = render(<Experience />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Experience" }),
    ).toBeDefined();
    expect(
      screen.getByText(
        "Software Developer Intern, Tito Solutions · August 2026 – present",
      ),
    ).toBeDefined();

    const intro = screen.getByText("290+ merged pull requests").closest("p");
    expect(intro?.textContent).toContain("100+ employees");

    for (const name of ["Ticketo", "T201 HRIS", "Tito Awards"]) {
      expect(screen.getByRole("heading", { level: 3, name })).toBeDefined();
    }

    const ticketo = screen
      .getByRole("heading", { level: 3, name: "Ticketo" })
      .closest("article");
    expect(ticketo).not.toBeNull();
    const facts = Array.from(ticketo?.querySelectorAll("dt") ?? []).map(
      (dt) => dt.textContent,
    );
    expect(facts).toEqual(["4s → 0", "~50×"]);
    expect(ticketo?.querySelector("p.max-w-prose")).not.toBeNull();

    const images = screen.getAllByRole("img");
    expect(images).toHaveLength(3);

    const pair = container.querySelector(".md\\:grid-cols-2");
    const pairNames = Array.from(pair?.querySelectorAll("h3") ?? []).map(
      (h3) => h3.textContent,
    );
    expect(pairNames).toEqual(["T201 HRIS", "Tito Awards"]);
    for (const article of pair?.querySelectorAll("article") ?? []) {
      expect(article.querySelector("p:last-of-type")?.className).toContain(
        "max-w-prose",
      );
    }
  });
});
