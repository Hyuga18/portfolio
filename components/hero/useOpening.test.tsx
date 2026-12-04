import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { OPENING } from "@/components/stack/motion";
import { OPENING_KEY } from "@/components/stack/capability";
import {
  MAX_OPENING_FRAME_DT,
  READY_FAIL_OPEN_MS,
  useOpening,
} from "./useOpening";

function Probe({ waitForReady = false }: { waitForReady?: boolean }) {
  const { playing, t, total, start, skip } = useOpening({ waitForReady });
  return (
    <div>
      <span data-testid="playing">{String(playing)}</span>
      <span data-testid="t">{t}</span>
      <span data-testid="total">{total}</span>
      <button type="button" onClick={start}>
        Start
      </button>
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
    document.documentElement.className = "";
    delete document.documentElement.dataset.opening;
    delete document.documentElement.dataset.openingSkipped;
    window.history.replaceState(null, "", "/");
  });

  afterEach(() => {
    cleanup();
    document.documentElement.className = "";
    delete document.documentElement.dataset.opening;
    delete document.documentElement.dataset.openingSkipped;
    window.history.replaceState(null, "", "/");
    vi.useRealTimers();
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
    document.documentElement.dataset.opening = "active";
    render(<Probe />);

    expect(screen.getByTestId("playing").textContent).toBe("false");
    expect(Number(screen.getByTestId("t").textContent)).toBe(OPENING.desktop);
    expect(document.documentElement.dataset.opening).toBeUndefined();
  });

  it("holds t at 0 until start() fires when waitForReady is true", () => {
    mockMatchMedia({});
    document.documentElement.dataset.opening = "active";
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    render(<Probe waitForReady />);

    expect(screen.getByTestId("playing").textContent).toBe("true");
    expect(Number(screen.getByTestId("t").textContent)).toBe(0);
    expect(rafCallbacks).toHaveLength(0);
    expect(document.documentElement.dataset.opening).toBe("active");

    act(() => {
      screen.getByRole("button", { name: "Start" }).click();
    });

    expect(document.documentElement.dataset.opening).toBeUndefined();
    expect(rafCallbacks).toHaveLength(1);

    act(() => {
      rafCallbacks[0]?.(1000);
    });
    expect(Number(screen.getByTestId("t").textContent)).toBe(0);

    // Normal 30ms frame advances by exact 0.03s.
    act(() => {
      rafCallbacks[1]?.(1030);
    });
    expect(Number(screen.getByTestId("t").textContent)).toBeCloseTo(0.03, 4);

    // A heavy 2500ms shader-compile stall clamps to MAX_OPENING_FRAME_DT instead of teleporting past the opening.
    act(() => {
      rafCallbacks[2]?.(3530);
    });
    expect(screen.getByTestId("playing").textContent).toBe("true");
    expect(Number(screen.getByTestId("t").textContent)).toBeCloseTo(
      0.03 + MAX_OPENING_FRAME_DT,
      4,
    );
  });

  it("fails open and reveals when waitForReady never receives start()", () => {
    vi.useFakeTimers();
    mockMatchMedia({});
    document.documentElement.dataset.opening = "active";

    render(<Probe waitForReady />);

    expect(screen.getByTestId("playing").textContent).toBe("true");
    expect(document.documentElement.dataset.opening).toBe("active");

    act(() => {
      vi.advanceTimersByTime(READY_FAIL_OPEN_MS);
    });

    expect(screen.getByTestId("playing").textContent).toBe("false");
    expect(Number(screen.getByTestId("t").textContent)).toBe(OPENING.desktop);
    expect(document.documentElement.dataset.opening).toBeUndefined();
  });

  it("skips without flashing when entering via client-side navigation without pre-paint gate or with a hash", () => {
    mockMatchMedia({});
    document.documentElement.classList.add("js");
    render(<Probe waitForReady />);
    expect(screen.getByTestId("playing").textContent).toBe("false");
    expect(Number(screen.getByTestId("t").textContent)).toBe(OPENING.desktop);
    cleanup();

    window.sessionStorage.clear();
    document.documentElement.className = "";
    window.history.replaceState(null, "", "/#work");
    render(<Probe waitForReady />);
    expect(screen.getByTestId("playing").textContent).toBe("false");
  });

  it("settles immediately if prefers-reduced-motion turns on mid-opening", () => {
    let changeHandler: ((event: MediaQueryListEvent) => void) | null = null;
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: vi.fn((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(
          (type: string, cb: (event: MediaQueryListEvent) => void) => {
            if (query === "(prefers-reduced-motion: reduce)" && type === "change") {
              changeHandler = cb;
            }
          },
        ),
        removeEventListener: vi.fn(),
      })),
    });

    document.documentElement.dataset.opening = "active";
    render(<Probe waitForReady />);
    expect(screen.getByTestId("playing").textContent).toBe("true");
    expect(changeHandler).not.toBeNull();

    act(() => {
      changeHandler?.({ matches: true } as MediaQueryListEvent);
    });

    expect(screen.getByTestId("playing").textContent).toBe("false");
    expect(Number(screen.getByTestId("t").textContent)).toBe(OPENING.desktop);
    expect(document.documentElement.dataset.opening).toBeUndefined();
  });

  it("survives React StrictMode double-mount and completes naturally via clamped frames", () => {
    mockMatchMedia({});
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    render(
      <StrictMode>
        <Probe waitForReady />
      </StrictMode>,
    );

    expect(screen.getByTestId("playing").textContent).toBe("true");
    act(() => {
      screen.getByRole("button", { name: "Start" }).click();
    });

    let now = 1000;
    for (let i = 0; i < 60 && rafCallbacks.length > i; i += 1) {
      const cb = rafCallbacks[i];
      act(() => {
        cb?.(now);
      });
      now += 40;
    }

    expect(screen.getByTestId("playing").textContent).toBe("false");
    expect(Number(screen.getByTestId("t").textContent)).toBe(OPENING.desktop);
  });

  it("defers the fail-open timer while the document starts hidden", () => {
    vi.useFakeTimers();
    mockMatchMedia({});
    let hidden = true;
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => hidden,
    });

    render(<Probe waitForReady />);
    expect(screen.getByTestId("playing").textContent).toBe("true");

    act(() => {
      vi.advanceTimersByTime(READY_FAIL_OPEN_MS + 1000);
    });
    // Still waiting because tab has not become visible yet.
    expect(screen.getByTestId("playing").textContent).toBe("true");

    hidden = false;
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
      vi.advanceTimersByTime(READY_FAIL_OPEN_MS);
    });
    expect(screen.getByTestId("playing").textContent).toBe("false");
    delete (document as unknown as { hidden?: boolean }).hidden;
  });
});
