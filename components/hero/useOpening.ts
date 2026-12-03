"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { shouldPlayOpening } from "@/components/stack/capability";
import { OPENING } from "@/components/stack/motion";

export type OpeningState = {
  playing: boolean;
  t: number;
  total: number;
  skip: () => void;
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

function createOpeningStore() {
  let initialized = false;
  let skipped = false;
  let snapshot: OpeningSnapshot = SERVER_SNAPSHOT;
  const listeners = new Set<() => void>();
  let rafId: number | null = null;
  let startTime: number | null = null;
  let listeningForSkip = false;

  const emit = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const stopLoop = () => {
    if (rafId !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
    }
    rafId = null;
    startTime = null;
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
    stopLoop();
    detachSkipListeners();
    if (!snapshot.playing && snapshot.t === snapshot.total) {
      return;
    }
    snapshot = { playing: false, t: snapshot.total, total: snapshot.total };
    emit();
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
    if (startTime === null) {
      startTime = now;
    }
    const elapsed = Math.max(0, (now - startTime) / 1000);
    if (elapsed >= snapshot.total) {
      skip();
      return;
    }
    snapshot = { playing: true, t: elapsed, total: snapshot.total };
    emit();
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
    rafId = requestAnimationFrame(tick);
  };

  const ensureInitialized = () => {
    if (initialized || typeof window === "undefined") {
      return;
    }
    initialized = true;
    const isMobile = matchesMedia("(max-width: 800px)");
    const total = isMobile ? OPENING.mobile : OPENING.desktop;
    const reduced = matchesMedia("(prefers-reduced-motion: reduce)");
    const skippedEarly =
      skipped || document.documentElement.dataset.openingSkipped === "1";
    const storage = getSafeSessionStorage();

    if (skippedEarly) {
      shouldPlayOpening(storage);
      if (snapshot.playing || snapshot.t !== total || snapshot.total !== total) {
        snapshot = { playing: false, t: total, total };
      }
      return;
    }

    const canAnimate = typeof requestAnimationFrame === "function";
    const shouldPlay = !reduced && canAnimate && shouldPlayOpening(storage);
    if (shouldPlay) {
      snapshot = { playing: true, t: 0, total };
    } else if (
      snapshot.playing ||
      snapshot.t !== total ||
      snapshot.total !== total
    ) {
      snapshot = { playing: false, t: total, total };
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
        startLoop();
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          stopLoop();
          detachSkipListeners();
        }
      };
    },
    skip,
  };
}

function getServerSnapshot(): OpeningSnapshot {
  return SERVER_SNAPSHOT;
}

export function useOpening(): OpeningState {
  const [store] = useState(createOpeningStore);
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    getServerSnapshot,
  );
  const skip = useCallback(() => store.skip(), [store]);

  return {
    playing: snapshot.playing,
    t: snapshot.t,
    total: snapshot.total,
    skip,
  };
}
