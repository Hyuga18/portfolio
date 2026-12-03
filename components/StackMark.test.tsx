import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { StackMark } from "./StackMark";

describe("StackMark", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders a decorative SVG with all three layers active", () => {
    const { container } = render(
      <StackMark layers={["interface", "api", "data"]} />,
    );

    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("width")).toBe("44");
    expect(svg?.getAttribute("height")).toBe("44");

    for (const layer of ["interface", "api", "data"]) {
      const group = svg?.querySelector(`[data-layer="${layer}"]`);
      expect(group).not.toBeNull();
      expect(group?.getAttribute("data-active")).toBe("true");
    }
  });

  it("marks omitted layers inactive and honors a custom size", () => {
    const { container } = render(
      <StackMark layers={["interface", "data"]} size={32} />,
    );

    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("width")).toBe("32");
    expect(svg?.getAttribute("height")).toBe("32");
    expect(
      svg?.querySelector('[data-layer="interface"]')?.getAttribute("data-active"),
    ).toBe("true");
    expect(
      svg?.querySelector('[data-layer="api"]')?.getAttribute("data-active"),
    ).toBe("false");
    expect(
      svg?.querySelector('[data-layer="data"]')?.getAttribute("data-active"),
    ).toBe("true");
  });
});
