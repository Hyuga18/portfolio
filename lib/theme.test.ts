import { afterEach, describe, expect, it, vi } from "vitest";
import {
  THEME_KEY,
  nextThemeChoice,
  readStoredTheme,
  resolveTheme,
  themeInitScript,
  writeStoredTheme,
} from "./theme";

describe("theme helpers", () => {
  afterEach(() => {
    // Detach any pre-hydration skip listeners installed by themeInitScript.
    (
      window as Window & { __cleanupOpeningPreSkip?: () => void }
    ).__cleanupOpeningPreSkip?.();
    window.localStorage.clear();
    window.sessionStorage.clear();
    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.opening;
    delete document.documentElement.dataset.openingSkipped;
    document.documentElement.className = "";
    window.history.replaceState(null, "", "/");
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("exports the expected storage key", () => {
    expect(THEME_KEY).toBe("theme");
  });

  it("resolves system and explicit theme choices", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("falls back to system when storage is missing, invalid, or throws", () => {
    expect(
      readStoredTheme({
        getItem: () => {
          throw new Error("storage blocked");
        },
      }),
    ).toBe("system");
    expect(readStoredTheme({ getItem: () => "purple" })).toBe("system");
    expect(readStoredTheme({ getItem: () => null })).toBe("system");
    expect(readStoredTheme(null)).toBe("system");
  });

  it("reads valid stored theme choices", () => {
    expect(readStoredTheme({ getItem: () => "light" })).toBe("light");
    expect(readStoredTheme({ getItem: () => "dark" })).toBe("dark");
    expect(readStoredTheme({ getItem: () => "system" })).toBe("system");
  });

  it("skips the active system theme on first click and visits all three modes", () => {
    expect(nextThemeChoice("system", false)).toBe("dark");
    expect(nextThemeChoice("dark", false)).toBe("light");
    expect(nextThemeChoice("light", false)).toBe("system");

    expect(nextThemeChoice("system", true)).toBe("light");
    expect(nextThemeChoice("light", true)).toBe("dark");
    expect(nextThemeChoice("dark", true)).toBe("system");

    expect(nextThemeChoice("system")).toBe("dark");
  });

  it("writes stored theme safely when storage throws or is null", () => {
    const setItem = vi.fn();
    const removeItem = vi.fn();

    expect(writeStoredTheme("light", { setItem, removeItem })).toBe(true);
    expect(setItem).toHaveBeenCalledWith(THEME_KEY, "light");

    expect(writeStoredTheme("system", { setItem, removeItem })).toBe(true);
    expect(removeItem).toHaveBeenCalledWith(THEME_KEY);

    expect(
      writeStoredTheme("dark", {
        setItem: () => {
          throw new Error("quota exceeded");
        },
        removeItem: () => {
          throw new Error("quota exceeded");
        },
      }),
    ).toBe(false);

    expect(writeStoredTheme("dark", null)).toBe(false);
  });

  it("executes themeInitScript cleanly with invalid or throwing localStorage", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));

    window.localStorage.setItem(THEME_KEY, "purple");
    new Function(themeInitScript)();
    expect(document.documentElement.classList.contains("js")).toBe(true);
    expect(document.documentElement.dataset.theme).toBe("dark");

    delete document.documentElement.dataset.theme;
    document.documentElement.className = "";
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    new Function(themeInitScript)();
    expect(document.documentElement.classList.contains("js")).toBe(true);
    expect(document.documentElement.dataset.theme).toBe("dark");

    vi.restoreAllMocks();
    window.localStorage.setItem(THEME_KEY, "light");
    new Function(themeInitScript)();
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("records a pre-hydration opening skip once and skips listener attachment when opening already ran", () => {
    new Function(themeInitScript)();
    expect(document.documentElement.dataset.opening).toBe("active");
    expect(document.documentElement.dataset.openingSkipped).toBeUndefined();

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(document.documentElement.dataset.opening).toBeUndefined();
    expect(document.documentElement.dataset.openingSkipped).toBe("1");
    expect(window.sessionStorage.getItem("opening")).toBe("1");

    delete document.documentElement.dataset.openingSkipped;
    new Function(themeInitScript)();
    expect(document.documentElement.dataset.opening).toBeUndefined();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(document.documentElement.dataset.openingSkipped).toBeUndefined();
  });

  it("does not activate pre-paint opening under reduced motion or off the home route", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
    }));

    new Function(themeInitScript)();
    expect(document.documentElement.dataset.opening).toBeUndefined();

    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    window.history.replaceState(null, "", "/work/aniugnay");
    new Function(themeInitScript)();
    expect(document.documentElement.dataset.opening).toBeUndefined();
  });

  it("fails open, records skipped state, and detaches listeners if hydration never runs", () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));

    new Function(themeInitScript)();
    expect(document.documentElement.dataset.opening).toBe("active");

    vi.advanceTimersByTime(6000);
    expect(document.documentElement.dataset.opening).toBeUndefined();
    expect(document.documentElement.dataset.openingSkipped).toBe("1");
    expect(window.sessionStorage.getItem("opening")).toBe("1");

    // Listeners were detached by the timeout, so subsequent events do not re-stamp openingSkipped.
    delete document.documentElement.dataset.openingSkipped;
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(document.documentElement.dataset.openingSkipped).toBeUndefined();
  });

  it("exposes a pre-skip cleanup hook that detaches listeners and cancels the fail-open timer", () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));

    new Function(themeInitScript)();
    expect(document.documentElement.dataset.opening).toBe("active");

    (
      window as Window & { __cleanupOpeningPreSkip?: () => void }
    ).__cleanupOpeningPreSkip?.();

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(document.documentElement.dataset.openingSkipped).toBeUndefined();
    vi.advanceTimersByTime(6000);
    expect(document.documentElement.dataset.openingSkipped).toBeUndefined();
  });

  it("handles throwing sessionStorage without crashing pre-hydration skip", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    new Function(themeInitScript)();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(document.documentElement.dataset.openingSkipped).toBe("1");
  });
});
