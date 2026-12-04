import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeToggle, resetThemeMemoryFallback } from "./ThemeToggle";

function createMatchMediaMock(initialDark: boolean) {
  let dark = initialDark;
  const mediaListeners = new Set<(event: MediaQueryListEvent) => void>();

  const mock = vi.fn().mockImplementation((query: string) => ({
    get matches() {
      return query === "(prefers-color-scheme: dark)" ? dark : false;
    },
    media: query,
    onchange: null,
    addEventListener: (
      _event: string,
      listener: (event: MediaQueryListEvent) => void,
    ) => {
      mediaListeners.add(listener);
    },
    removeEventListener: (
      _event: string,
      listener: (event: MediaQueryListEvent) => void,
    ) => {
      mediaListeners.delete(listener);
    },
    dispatchEvent: () => true,
  }));

  return {
    mock,
    setDark(nextDark: boolean) {
      dark = nextDark;
      const event = { matches: nextDark } as MediaQueryListEvent;
      mediaListeners.forEach((listener) => listener(event));
    },
  };
}

describe("ThemeToggle", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetThemeMemoryFallback();
    delete document.documentElement.dataset.theme;
    document.documentElement.className = "";
  });

  afterEach(() => {
    cleanup();
    resetThemeMemoryFallback();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("cycles System -> Light -> Dark -> System and updates html[data-theme]", async () => {
    const media = createMatchMediaMock(true);
    vi.stubGlobal("matchMedia", media.mock);

    const user = userEvent.setup();
    render(<ThemeToggle />);

    const button = screen.getByRole("button", { name: "Theme: System" });
    expect(document.documentElement.dataset.theme).toBe("dark");

    await user.click(button);
    expect(screen.getByRole("button", { name: "Theme: Light" })).toBeDefined();
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(window.localStorage.getItem("theme")).toBe("light");

    await user.click(button);
    expect(screen.getByRole("button", { name: "Theme: Dark" })).toBeDefined();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("theme")).toBe("dark");

    await user.click(button);
    expect(screen.getByRole("button", { name: "Theme: System" })).toBeDefined();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("theme")).toBeNull();
  });

  it("skips Light on first click under a light system scheme (System -> Dark -> Light -> System)", async () => {
    const media = createMatchMediaMock(false);
    vi.stubGlobal("matchMedia", media.mock);

    const user = userEvent.setup();
    render(<ThemeToggle />);

    const button = screen.getByRole("button", { name: "Theme: System" });
    expect(document.documentElement.dataset.theme).toBe("light");

    await user.click(button);
    expect(screen.getByRole("button", { name: "Theme: Dark" })).toBeDefined();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("theme")).toBe("dark");

    await user.click(button);
    expect(screen.getByRole("button", { name: "Theme: Light" })).toBeDefined();
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(window.localStorage.getItem("theme")).toBe("light");

    await user.click(button);
    expect(screen.getByRole("button", { name: "Theme: System" })).toBeDefined();
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(window.localStorage.getItem("theme")).toBeNull();
  });

  it("follows mid-visit system changes only when set to System", async () => {
    const media = createMatchMediaMock(false);
    vi.stubGlobal("matchMedia", media.mock);

    const user = userEvent.setup();
    render(<ThemeToggle />);
    expect(document.documentElement.dataset.theme).toBe("light");

    act(() => {
      media.setDark(true);
    });
    expect(document.documentElement.dataset.theme).toBe("dark");

    await user.click(screen.getByRole("button", { name: "Theme: System" }));
    expect(document.documentElement.dataset.theme).toBe("light");

    act(() => {
      media.setDark(true);
    });
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("keeps the chosen theme across remounts when localStorage throws", async () => {
    const media = createMatchMediaMock(true);
    vi.stubGlobal("matchMedia", media.mock);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    const user = userEvent.setup();
    const { unmount } = render(<ThemeToggle />);

    await user.click(screen.getByRole("button", { name: "Theme: System" }));
    expect(screen.getByRole("button", { name: "Theme: Light" })).toBeDefined();
    expect(document.documentElement.dataset.theme).toBe("light");

    unmount();
    render(<ThemeToggle />);
    expect(screen.getByRole("button", { name: "Theme: Light" })).toBeDefined();
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});
