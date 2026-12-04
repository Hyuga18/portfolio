"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { shouldPlayOpening } from "@/components/stack/capability";
import { OPENING } from "@/components/stack/motion";

export type OpeningState = {
  playing: boolean;
  t: number;
  total: number;
  start: () => void;
  skip: () => void;
};

export type UseOpeningOptions = {
  waitForReady?: boolean;
};

type OpeningSnapshot = {
  playing: boolean;
  t: number;
  total: number;
};

const SERVER_SNAPSHOT: OpeningSnapshot = {
  playing: false,
  t: OPENING.desktop,
  total: OPENING.desktop,
};

const SKIP_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
export const READY_FAIL_OPEN_MS = 4500;
export const MAX_OPENING_FRAME_DT = 0.05;

function matchesMedia(query: string): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  try {
    return window.matchMedia(query).matches;
  } catch {
    return false;
  }
}

function getSafeSessionStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function clearOpeningAttribute(): void {
  if (typeof document !== "undefined") {
    delete document.documentElement.dataset.opening;
  }
}

function cleanupPreHydrationSkip(): void {
  if (typeof window === "undefined") {
    return;
  }
  const win = window as Window & { __cleanupOpeningPreSkip?: () => void };
  win.__cleanupOpeningPreSkip?.();
}

function createOpeningStore(waitForReady: boolean) {
  let initialized = false;
  let skipped = false;
  let ready = !waitForReady;
  let snapshot: OpeningSnapshot = SERVER_SNAPSHOT;
  const listeners = new Set<() => void>();
  let rafId: number | null = null;
  let readyTimerId: ReturnType<typeof setTimeout> | null = null;
  let elapsed = 0;
  let lastTime: number | null = null;
  let listeningForSkip = false;
  let listeningForVisibility = false;
  let reducedMotionMedia: MediaQueryList | null = null;

  const emit = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const detachVisibilityListener = () => {
    if (!listeningForVisibility || typeof document === "undefined") {
      return;
    }
    listeningForVisibility = false;
    document.removeEventListener("visibilitychange", handleVisibilityChange);
  };

  const detachReducedMotionListener = () => {
    if (!reducedMotionMedia) {
      return;
    }
    try {
      reducedMotionMedia.removeEventListener("change", handleReducedMotionChange);
    } catch {
      // Ignore cleanup errors on mocked/legacy MediaQueryList instances.
    }
    reducedMotionMedia = null;
  };

  const clearReadyTimer = () => {
    if (readyTimerId !== null) {
      clearTimeout(readyTimerId);
      readyTimerId = null;
    }
    detachVisibilityListener();
  };

  const stopLoop = () => {
    if (rafId !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
    }
    rafId = null;
    lastTime = null;
  };

  const detachSkipListeners = () => {
    if (!listeningForSkip || typeof window === "undefined") {
      return;
    }
    listeningForSkip = false;
    for (const eventName of SKIP_EVENTS) {
      window.removeEventListener(eventName, skip, true);
    }
  };

  const skip = () => {
    skipped = true;
    cleanupPreHydrationSkip();
    clearReadyTimer();
    stopLoop();
    detachSkipListeners();
    detachReducedMotionListener();
    clearOpeningAttribute();
    if (!snapshot.playing && snapshot.t === snapshot.total) {
      return;
    }
    snapshot = { playing: false, t: snapshot.total, total: snapshot.total };
    emit();
  };

  function handleReducedMotionChange(event: MediaQueryListEvent) {
    if (event.matches) {
      skip();
    }
  }

  const attachReducedMotionListener = () => {
    if (
      reducedMotionMedia ||
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }
    try {
      const media = window.matchMedia("(prefers-reduced-motion: reduce)");
      if (typeof media.addEventListener !== "function") {
        return;
      }
      media.addEventListener("change", handleReducedMotionChange);
      reducedMotionMedia = media;
    } catch {
      // Ignore unsupported matchMedia environments.
    }
  };

  const attachSkipListeners = () => {
    if (listeningForSkip || typeof window === "undefined") {
      return;
    }
    listeningForSkip = true;
    for (const eventName of SKIP_EVENTS) {
      window.addEventListener(eventName, skip, { passive: true, capture: true });
    }
  };

  const tick = (now: number) => {
    if (!snapshot.playing) {
      rafId = null;
      return;
    }
    clearOpeningAttribute();
    if (lastTime !== null) {
      const dt = Math.min(
        Math.max((now - lastTime) / 1000, 0),
        MAX_OPENING_FRAME_DT,
      );
      elapsed += dt;
    }
    lastTime = now;
    if (elapsed >= snapshot.total) {
      skip();
      return;
    }
    if (elapsed !== snapshot.t) {
      snapshot = { playing: true, t: elapsed, total: snapshot.total };
      emit();
    }
    rafId = requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (
      !snapshot.playing ||
      rafId !== null ||
      typeof requestAnimationFrame !== "function"
    ) {
      return;
    }
    attachSkipListeners();
    attachReducedMotionListener();
    rafId = requestAnimationFrame(tick);
  };

  const armReadyTimer = () => {
    if (!snapshot.playing || ready || readyTimerId !== null) {
      return;
    }
    readyTimerId = setTimeout(() => {
      readyTimerId = null;
      skip();
    }, READY_FAIL_OPEN_MS);
  };

  function handleVisibilityChange() {
    if (typeof document === "undefined" || document.hidden) {
      return;
    }
    detachVisibilityListener();
    armReadyTimer();
  }

  const startReadyTimer = () => {
    if (!snapshot.playing || ready || readyTimerId !== null) {
      return;
    }
    attachSkipListeners();
    attachReducedMotionListener();
    if (typeof document !== "undefined" && document.hidden) {
      if (!listeningForVisibility) {
        listeningForVisibility = true;
        document.addEventListener("visibilitychange", handleVisibilityChange);
      }
      return;
    }
    armReadyTimer();
  };

  const start = () => {
    ready = true;
    clearReadyTimer();
    if (!snapshot.playing || listeners.size === 0) {
      return;
    }
    clearOpeningAttribute();
    startLoop();
  };

  const ensureInitialized = () => {
    if (initialized || typeof window === "undefined") {
      return;
    }
    initialized = true;
    cleanupPreHydrationSkip();
    const isMobile = matchesMedia("(max-width: 800px)");
    const total = isMobile ? OPENING.mobile : OPENING.desktop;
    const reduced = matchesMedia("(prefers-reduced-motion: reduce)");
    const skippedEarly =
      skipped || document.documentElement.dataset.openingSkipped === "1";
    const enteredWithoutPrePaintGate =
      document.documentElement.classList.contains("js") &&
      document.documentElement.dataset.opening !== "active";
    const hasHashTarget = Boolean(window.location.hash);
    const storage = getSafeSessionStorage();

    if (skippedEarly || enteredWithoutPrePaintGate || hasHashTarget) {
      shouldPlayOpening(storage);
      clearOpeningAttribute();
      if (snapshot.playing || snapshot.t !== total || snapshot.total !== total) {
        snapshot = { playing: false, t: total, total };
      }
      return;
    }

    const canAnimate = typeof requestAnimationFrame === "function";
    const shouldPlay = !reduced && canAnimate && shouldPlayOpening(storage);
    if (shouldPlay) {
      snapshot = { playing: true, t: 0, total };
    } else {
      clearOpeningAttribute();
      if (snapshot.playing || snapshot.t !== total || snapshot.total !== total) {
        snapshot = { playing: false, t: total, total };
      }
    }
  };

  return {
    getSnapshot(): OpeningSnapshot {
      return snapshot;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      const prev = snapshot;
      ensureInitialized();
      if (snapshot !== prev) {
        emit();
      }
      if (snapshot.playing) {
        if (ready) {
          startLoop();
        } else {
          startReadyTimer();
        }
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          clearReadyTimer();
          stopLoop();
          detachSkipListeners();
          detachReducedMotionListener();
        }
      };
    },
    start,
    skip,
  };
}

function getServerSnapshot(): OpeningSnapshot {
  return SERVER_SNAPSHOT;
}

export function useOpening(options?: UseOpeningOptions): OpeningState {
  const waitForReady = options?.waitForReady ?? false;
  const [store] = useState(() => createOpeningStore(waitForReady));
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    getServerSnapshot,
  );
  const start = useCallback(() => store.start(), [store]);
  const skip = useCallback(() => store.skip(), [store]);

  return {
    playing: snapshot.playing,
    t: snapshot.t,
    total: snapshot.total,
    start,
    skip,
  };
}
