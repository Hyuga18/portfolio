import type { ComponentPropsWithoutRef, JSX, ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { createMDXComponents, useMDXComponents } from "./mdx-components";

function requireComponent<K extends keyof JSX.IntrinsicElements>(
  component: unknown,
): (props: ComponentPropsWithoutRef<K>) => ReactNode {
  if (typeof component !== "function") {
    throw new Error("Expected an MDX function component");
  }
  return component as (props: ComponentPropsWithoutRef<K>) => ReactNode;
}

describe("mdx-components", () => {
  afterEach(() => {
    cleanup();
  });

  const components = useMDXComponents();

  it("handles external, internal, anchor, mailto, and unsafe link schemes safely", () => {
    const Anchor = requireComponent<"a">(components.a);

    render(
      <div>
        <Anchor href="https://example.com">External</Anchor>
        <Anchor href="/work/brewscout">Internal</Anchor>
        <Anchor href="#the-problem">Anchor</Anchor>
        <Anchor href="mailto:jobga1234@gmail.com">Email</Anchor>
        <Anchor href="//evil.example/phish">Protocol relative</Anchor>
        <Anchor href={"/\\evil.example/phish"}>Backslash protocol relative</Anchor>
        <Anchor href={"/\t/evil.example/phish"}>Tab protocol relative</Anchor>
        <Anchor href={"/\n/evil.example/phish"}>Newline protocol relative</Anchor>
        <Anchor href={"/\r/evil.example/phish"}>CR protocol relative</Anchor>
        <Anchor href="javascript:alert(1)">Unsafe</Anchor>
        <Anchor href={"mailto:user@example.com\nBcc:evil@example.com"}>
          Control char mailto
        </Anchor>
        <Anchor href={"#section\r\ninject"}>Control char hash</Anchor>
      </div>,
    );

    const external = screen.getByRole("link", { name: "External" });
    expect(external.getAttribute("href")).toBe("https://example.com");
    expect(external.getAttribute("target")).toBe("_blank");
    expect(external.getAttribute("rel")).toBe("noopener noreferrer");

    const internal = screen.getByRole("link", { name: "Internal" });
    expect(internal.getAttribute("href")).toBe("/work/brewscout");
    expect(internal.getAttribute("target")).toBeNull();

    const anchor = screen.getByRole("link", { name: "Anchor" });
    expect(anchor.getAttribute("href")).toBe("#the-problem");
    expect(anchor.getAttribute("target")).toBeNull();

    const email = screen.getByRole("link", { name: "Email" });
    expect(email.getAttribute("href")).toBe("mailto:jobga1234@gmail.com");
    expect(email.getAttribute("target")).toBeNull();

    for (const label of [
      "Protocol relative",
      "Backslash protocol relative",
      "Tab protocol relative",
      "Newline protocol relative",
      "CR protocol relative",
      "Unsafe",
      "Control char mailto",
      "Control char hash",
    ]) {
      expect(screen.queryByRole("link", { name: label })).toBeNull();
      expect(screen.getByText(label).tagName).toBe("SPAN");
    }
  });

  it("renders valid images with fallback dimensions when width or height is invalid", () => {
    const Img = requireComponent<"img">(components.img);

    render(
      <div>
        <Img
          src="/work/aniugnay.jpg"
          alt="AniUgnay screen"
          width="-100"
          height="Infinity"
        />
        <Img
          src="/work/brewscout.jpg"
          alt="Brewscout screen"
          width="1200"
          height="750"
        />
        <Img src="" alt="Empty" />
        <Img src="https://evil.example/pixel.png" alt="Remote" />
        <Img src="//evil.example/pixel.png" alt="Protocol relative image" />
        <Img src="data:image/svg+xml,<svg/>" alt="Data URI" />
      </div>,
    );

    const images = screen.getAllByRole("img");
    expect(images).toHaveLength(2);
    expect(images[0]?.getAttribute("width")).toBe("1440");
    expect(images[0]?.getAttribute("height")).toBe("900");
    expect(images[1]?.getAttribute("width")).toBe("1200");
    expect(images[1]?.getAttribute("height")).toBe("750");
  });

  it("generates stable anchor ids on h2 headings, expands image paragraphs, and styles fenced code blocks", () => {
    const Heading2 = requireComponent<"h2">(components.h2);
    const Paragraph = requireComponent<"p">(components.p);
    const Pre = requireComponent<"pre">(components.pre);

    const { container } = render(
      <div>
        <Heading2>The problem</Heading2>
        <Heading2>What I&apos;d do next</Heading2>
        <Paragraph>Plain text</Paragraph>
        <Pre>
          <code>const ok = true;</code>
        </Pre>
      </div>,
    );

    const headings = container.querySelectorAll("h2");
    expect(headings[0]?.getAttribute("id")).toBe("the-problem");
    expect(headings[1]?.getAttribute("id")).toBe("what-id-do-next");

    const PrefixedH2 = requireComponent<"h2">(
      createMDXComponents("brewscout").h2,
    );
    const { container: prefixed } = render(
      <div>
        <PrefixedH2>The hardest part</PrefixedH2>
        <PrefixedH2>
          Using <code>PostGIS</code> &amp; <em>MapLibre</em>
        </PrefixedH2>
        <PrefixedH2 id="">What I&apos;d do next</PrefixedH2>
        <PrefixedH2 id="   ">Whitespace id</PrefixedH2>
        <PrefixedH2 id="custom-anchor">Custom heading</PrefixedH2>
        <PrefixedH2 id="brewscout-already-prefixed">Already prefixed</PrefixedH2>
        <PrefixedH2>!!!</PrefixedH2>
      </div>,
    );
    const prefixedHeadings = prefixed.querySelectorAll("h2");
    expect(prefixedHeadings[0]?.getAttribute("id")).toBe(
      "brewscout-the-hardest-part",
    );
    expect(prefixedHeadings[1]?.getAttribute("id")).toBe(
      "brewscout-using-postgis-maplibre",
    );
    expect(prefixedHeadings[2]?.getAttribute("id")).toBe(
      "brewscout-what-id-do-next",
    );
    expect(prefixedHeadings[3]?.getAttribute("id")).toBe(
      "brewscout-whitespace-id",
    );
    expect(prefixedHeadings[4]?.getAttribute("id")).toBe(
      "brewscout-custom-anchor",
    );
    expect(prefixedHeadings[5]?.getAttribute("id")).toBe(
      "brewscout-already-prefixed",
    );
    expect(prefixedHeadings[6]?.getAttribute("id")).toBeNull();

    const { container: nested } = render(
      <div>
        <Heading2>
          Shipping <code>Next.js</code> <em>16</em>
        </Heading2>
        <Heading2 id="">Fallback on empty id</Heading2>
      </div>,
    );
    const nestedHeadings = nested.querySelectorAll("h2");
    expect(nestedHeadings[0]?.getAttribute("id")).toBe("shipping-next-js-16");
    expect(nestedHeadings[1]?.getAttribute("id")).toBe("fallback-on-empty-id");

    const p = container.querySelector("p");
    expect(p?.className).toContain("max-w-[62ch]");
    expect(p?.className).toContain("has-[img]:max-w-none");

    const pre = container.querySelector("pre");
    expect(pre?.className).toContain("overflow-x-auto");
  });
});
