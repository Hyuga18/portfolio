"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import {
  THEME_KEY,
  getSystemDark,
  nextThemeChoice,
  readStoredTheme,
  resolveTheme,
  writeStoredTheme,
  type ThemeChoice,
} from "@/lib/theme";

const LABELS: Record<ThemeChoice, { text: string; aria: string }> = {
  system: { text: "System", aria: "Theme: System" },
  light: { text: "Light", aria: "Theme: Light" },
  dark: { text: "Dark", aria: "Theme: Dark" },
};

const listeners = new Set<() => void>();
let memoryFallbackChoice: ThemeChoice | null = null;

export function resetThemeMemoryFallback(): void {
  memoryFallbackChoice = null;
}

function getSafeStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function getClientSnapshot(): ThemeChoice {
  if (memoryFallbackChoice !== null) {
    return memoryFallbackChoice;
  }
  return readStoredTheme(getSafeStorage());
}

function getServerSnapshot(): ThemeChoice {
  return "system";
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === THEME_KEY) {
      memoryFallbackChoice = null;
      listener();
    }
  };

  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function persistThemeChoice(next: ThemeChoice): void {
  const persisted = writeStoredTheme(next, getSafeStorage());
  memoryFallbackChoice = persisted ? null : next;
  listeners.forEach((listener) => listener());
}

function ThemeIcon({ choice }: { choice: ThemeChoice }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      {choice === "light" ? (
        <>
          <circle cx="8" cy="8" r="3" />
          <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4" />
        </>
      ) : choice === "dark" ? (
        <path d="M12.5 9.8A5 5 0 0 1 6.2 3.5a5.5 5.5 0 1 0 6.3 6.3Z" />
      ) : (
        <>
          <circle cx="8" cy="8" r="5.5" />
          <path
            d="M8 2.5a5.5 5.5 0 0 0 0 11Z"
            fill="currentColor"
            stroke="none"
          />
        </>
      )}
    </svg>
  );
}

export function ThemeToggle() {
  const choice = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  // Re-apply html.js and data-theme after React dev Strict Mode remounts,
  // and track OS color scheme changes while set to System. Read the live
  // client snapshot so the initial hydration commit never overwrites the
  // pre-paint script with the SSR "system" fallback.
  useLayoutEffect(() => {
    const activeChoice = getClientSnapshot();
    const root = document.documentElement;
    root.classList.add("js");
    root.dataset.theme = resolveTheme(activeChoice, getSystemDark());

    if (activeChoice !== "system" || typeof window.matchMedia !== "function") {
      return;
    }

    let media: MediaQueryList;
    try {
      media = window.matchMedia("(prefers-color-scheme: dark)");
    } catch {
      return;
    }

    const handleMediaChange = (event: MediaQueryListEvent) => {
      root.dataset.theme = resolveTheme("system", event.matches);
    };

    media.addEventListener("change", handleMediaChange);
    return () => {
      media.removeEventListener("change", handleMediaChange);
    };
  }, [choice]);

  const { text, aria } = LABELS[choice];

  return (
    <button
      type="button"
      onClick={() => persistThemeChoice(nextThemeChoice(choice, getSystemDark()))}
      aria-label={aria}
      title={aria}
      className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-none bg-surface px-3 text-base font-semibold leading-none text-ink transition-[scale,background-color,color] duration-100 ease-out hover:bg-accent hover:text-accent-ink active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 sm:min-w-28 sm:px-3.5"
    >
      <ThemeIcon choice={choice} />
      <span className="sr-only sm:not-sr-only">{text}</span>
    </button>
  );
}
