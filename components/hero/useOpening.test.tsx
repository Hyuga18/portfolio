import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { OPENING } from "@/components/stack/motion";
import { OPENING_KEY } from "@/components/stack/capability";
import { useOpening } from "./useOpening";

function Probe() {
  const { playing, t, total, skip } = useOpening();
  return (
    <div>
      <span data-testid="playing">{String(playing)}</span>
      <span data-testid="t">{t}</span>
      <span data-testid="total">{total}</span>
      <button type="button" onClick={skip}>
        Skip
      </button>
    </div>
  );
}

function mockMatchMedia(matchesMap: Record<string, boolean>) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn((query: string) => ({
      matches: Boolean(matchesMap[query]),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  });
}

describe("useOpening", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    delete document.documentElement.dataset.openingSkipped;
  });

  afterEach(() => {
    cleanup();
    delete document.documentElement.dataset.openingSkipped;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("plays once on desktop and skips on keydown", () => {
    mockMatchMedia({});
    render(<Probe />);

    expect(screen.getByTestId("playing").textContent).toBe("true");
    expect(Number(screen.getByTestId("total").textContent)).toBe(
      OPENING.desktop,
    );
    expect(window.sessionStorage.getItem(OPENING_KEY)).toBe("1");

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });

    expect(screen.getByTestId("playing").textContent).toBe("false");
    expect(Number(screen.getByTestId("t").textContent)).toBe(OPENING.desktop);
  });

  it("uses mobile duration when max-width: 800px matches", () => {
    mockMatchMedia({ "(max-width: 800px)": true });
    render(<Probe />);

    expect(screen.getByTestId("playing").textContent).toBe("true");
    expect(Number(screen.getByTestId("total").textContent)).toBe(OPENING.mobile);
  });

  it("does not play under reduced motion or after opening was already played", () => {
    mockMatchMedia({ "(prefers-reduced-motion: reduce)": true });
    render(<Probe />);
    expect(screen.getByTestId("playing").textContent).toBe("false");
    cleanup();

    mockMatchMedia({});
    window.sessionStorage.setItem(OPENING_KEY, "1");
    render(<Probe />);
    expect(screen.getByTestId("playing").textContent).toBe("false");
  });

  it("honors a pre-hydration interaction recorded on html[data-opening-skipped]", () => {
    mockMatchMedia({});
    document.documentElement.dataset.openingSkipped = "1";
    render(<Probe />);

    expect(screen.getByTestId("playing").textContent).toBe("false");
    expect(Number(screen.getByTestId("t").textContent)).toBe(OPENING.desktop);
    expect(window.sessionStorage.getItem(OPENING_KEY)).toBe("1");
  });

  it("stays in final visible state when requestAnimationFrame is unavailable", () => {
    mockMatchMedia({});
    vi.stubGlobal("requestAnimationFrame", undefined);
    render(<Probe />);

    expect(screen.getByTestId("playing").textContent).toBe("false");
    expect(Number(screen.getByTestId("t").textContent)).toBe(OPENING.desktop);
  });
});
