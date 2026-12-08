import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Hero } from "./Hero";

describe("Hero", () => {
  afterEach(() => {
    cleanup();
    window.sessionStorage.clear();
    delete document.documentElement.dataset.opening;
    delete document.documentElement.dataset.openingSkipped;
    document.documentElement.className = "";
  });

  it("renders the Poster heading, portrait, intro copy, and primary actions", () => {
    render(<Hero />);

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.textContent?.replace(/\s+/g, " ").trim()).toBe("Meinard Ga");

    const portrait = screen.getByRole("img", {
      name: "Meinard Ga in a dark suit, looking to the side",
    });
    expect(portrait.getAttribute("src")).toContain("me.png");

    expect(screen.getByText("Available full-time from April 2027")).toBeDefined();
    expect(
      screen.getByText("Available full-time from April 2027").parentElement
        ?.textContent,
    ).toBe("Full-stack developer Available full-time from April 2027");
    for (const credit of [
      "Cavite, Philippines (GMT+8)",
      "Tito Solutions",
      "March 2027",
    ]) {
      expect(screen.getByText(credit)).toBeDefined();
    }
    expect(
      screen.getByText(
        "React and Next.js in front, NestJS and Postgres behind.",
      ),
    ).toBeDefined();

    const workLink = screen.getByRole("link", { name: "See selected work" });
    expect(workLink.getAttribute("href")).toBe("#work");

    const cvLink = screen.getByRole("link", { name: "Download CV" });
    expect(cvLink.getAttribute("href")).toBe("/Meinard_Ga_Resume.pdf");
    expect(cvLink.hasAttribute("download")).toBe(true);

    const stackBox = document.querySelector(".hero-stack-box");
    expect(stackBox?.getAttribute("aria-hidden")).toBeNull();
    expect(
      screen.getByRole("img", {
        name: "The Stack: three layers, interface on top, API in the middle, data at the base.",
      }),
    ).toBeDefined();
  });

  it("hides the placement container when stack is explicitly null", () => {
    render(<Hero stack={null} />);

    const stackBox = document.querySelector(".hero-stack-box");
    expect(stackBox?.getAttribute("aria-hidden")).toBe("true");
  });

  it("renders an optional stack slot inside the placement container", () => {
    render(
      <Hero
        stack={
          <div role="img" aria-label="The Stack placeholder">
            Stack
          </div>
        }
      />,
    );

    const stack = screen.getByRole("img", { name: "The Stack placeholder" });
    expect(stack.parentElement?.className).toContain("hero-stack-box");
    expect(stack.parentElement?.getAttribute("aria-hidden")).toBeNull();
  });

  it("keeps the poster heading visible at t = 0 while holding the portrait for the opening spotlight", () => {
    document.documentElement.classList.add("js");
    document.documentElement.dataset.opening = "active";

    render(
      <Hero
        stack={
          <div role="img" aria-label="The Stack">
            Stack
          </div>
        }
      />,
    );

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.style.opacity).toBe("");
    for (const span of heading.querySelectorAll("span")) {
      expect(span.style.transform).toBe("");
    }

    const photo = document.querySelector<HTMLElement>("[data-opening-photo]");
    expect(photo?.style.opacity).toBe("0");
  });
});
