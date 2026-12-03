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
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    window.localStorage.clear();
    window.sessionStorage.clear();
    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.openingSkipped;
    document.documentElement.className = "";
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

  it("cycles system -> light -> dark -> system", () => {
    expect(nextThemeChoice("system")).toBe("light");
    expect(nextThemeChoice("light")).toBe("dark");
    expect(nextThemeChoice("dark")).toBe("system");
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
    expect(document.documentElement.dataset.openingSkipped).toBeUndefined();

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(document.documentElement.dataset.openingSkipped).toBe("1");
    expect(window.sessionStorage.getItem("opening")).toBe("1");

    delete document.documentElement.dataset.openingSkipped;
    new Function(themeInitScript)();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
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
