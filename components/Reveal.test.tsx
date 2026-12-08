import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { Reveal } from "./Reveal";

type MockObserverInstance = {
  callback: IntersectionObserverCallback;
  options?: IntersectionObserverInit;
  observe: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  unobserve: ReturnType<typeof vi.fn>;
};

function stubIntersectionObserver() {
  const instances: MockObserverInstance[] = [];

  class MockIntersectionObserver {
    callback: IntersectionObserverCallback;
    options?: IntersectionObserverInit;
    observe = vi.fn();
    disconnect = vi.fn();
    unobserve = vi.fn();

    constructor(
      callback: IntersectionObserverCallback,
      options?: IntersectionObserverInit,
    ) {
      this.callback = callback;
      this.options = options;
      instances.push(this);
    }
  }

  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  return instances;
}

function mockRect(
  rect: Partial<DOMRect>,
  onMeasure?: (el: HTMLElement) => void,
) {
  return vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockImplementation(function (this: HTMLElement) {
      onMeasure?.(this);
      return {
        x: 0,
        y: rect.top ?? 0,
        top: 0,
        bottom: 0,
        left: 0,
        right: 300,
        width: 300,
        height: 100,
        toJSON: () => ({}),
        ...rect,
      };
    });
}

describe("Reveal", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("measures before setting data-reveal, reveals on 15% intersection, and disconnects", () => {
    const observers = stubIntersectionObserver();
    let hadRevealDuringMeasure: boolean | null = null;
    mockRect({ top: 1200, bottom: 1300, height: 100 }, (el) => {
      hadRevealDuringMeasure = el.hasAttribute("data-reveal");
    });

    const { container } = render(
      <Reveal as="article" delay={2}>
        <p>Below the fold</p>
      </Reveal>,
    );

    const el = container.firstElementChild as HTMLElement;
    expect(hadRevealDuringMeasure).toBe(false);
    expect(el.tagName).toBe("ARTICLE");
    expect(el.hasAttribute("data-reveal")).toBe(true);
    expect(el.getAttribute("data-reveal-delay")).toBe("2");
    expect(el.hasAttribute("data-revealed")).toBe(false);

    expect(observers).toHaveLength(1);
    expect(observers[0]?.options?.threshold).toBe(0.15);
    expect(observers[0]?.observe).toHaveBeenCalledWith(el);

    observers[0]!.callback(
      [
        {
          isIntersecting: true,
          intersectionRatio: 0.2,
          target: el,
        } as unknown as IntersectionObserverEntry,
      ],
      {} as unknown as IntersectionObserver,
    );

    expect(el.hasAttribute("data-revealed")).toBe(true);
    expect(observers[0]?.disconnect).toHaveBeenCalledTimes(1);
  });

  it("reveals immediately without observing when element is already visible or above viewport", () => {
    const observers = stubIntersectionObserver();
    mockRect({ top: 100, bottom: 200, height: 100 });

    const { container } = render(
      <Reveal>
        <p>Already in view</p>
      </Reveal>,
    );

    const el = container.firstElementChild as HTMLElement;
    expect(el.hasAttribute("data-reveal")).toBe(true);
    expect(el.hasAttribute("data-revealed")).toBe(true);
    expect(observers).toHaveLength(0);

    cleanup();
    mockRect({ top: -200, bottom: -100, height: 100 });
    const above = render(
      <Reveal>
        <p>Above viewport</p>
      </Reveal>,
    );
    const aboveEl = above.container.firstElementChild as HTMLElement;
    expect(aboveEl.hasAttribute("data-revealed")).toBe(true);
    expect(observers).toHaveLength(0);
  });

  it("reveals immediately below the fold when IntersectionObserver is unavailable", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    mockRect({ top: 2000, bottom: 2100, height: 100 });

    const { container } = render(
      <Reveal>
        <p>No observer</p>
      </Reveal>,
    );

    const el = container.firstElementChild as HTMLElement;
    expect(el.hasAttribute("data-reveal")).toBe(true);
    expect(el.hasAttribute("data-revealed")).toBe(true);
  });

  it("disconnects observer on unmount", () => {
    const observers = stubIntersectionObserver();
    mockRect({ top: 1500, bottom: 1600, height: 100 });

    const { unmount } = render(
      <Reveal>
        <p>Pending</p>
      </Reveal>,
    );

    expect(observers).toHaveLength(1);
    unmount();
    expect(observers[0]?.disconnect).toHaveBeenCalledTimes(1);
  });
});
