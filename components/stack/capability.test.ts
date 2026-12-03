import { describe, expect, it } from "vitest";
import {
  OPENING_KEY,
  createFpsProbe,
  shouldPlayOpening,
  shouldUseStill,
} from "./capability";

describe("Stack capability checks and opening rule", () => {
  it("decides still fallback from reducedMotion, webgl, and deviceMemory", () => {
    expect(shouldUseStill({ reducedMotion: false, webgl: true })).toBe(false);
    expect(
      shouldUseStill({ reducedMotion: false, webgl: true, deviceMemory: 4 }),
    ).toBe(false);
    expect(
      shouldUseStill({ reducedMotion: false, webgl: true, deviceMemory: 2 }),
    ).toBe(true);
    expect(
      shouldUseStill({ reducedMotion: false, webgl: true, deviceMemory: 1 }),
    ).toBe(true);
    expect(
      shouldUseStill({ reducedMotion: true, webgl: true, deviceMemory: 8 }),
    ).toBe(true);
    expect(
      shouldUseStill({ reducedMotion: false, webgl: false, deviceMemory: 8 }),
    ).toBe(true);
  });

  it("evaluates frame rate over durationMs and settles to ok or slow", () => {
    const fastProbe = createFpsProbe(2000, 30);
    expect(fastProbe.verdict()).toBe("pending");
    for (let t = 0; t <= 2000; t += 16) {
      fastProbe.tick(t);
    }
    expect(fastProbe.verdict()).toBe("ok");

    const slowProbe = createFpsProbe(2000, 30);
    for (let t = 0; t <= 2000; t += 50) {
      slowProbe.tick(t);
    }
    expect(slowProbe.verdict()).toBe("slow");

    // Stays pending before duration elapses
    const pendingProbe = createFpsProbe(2000, 30);
    for (let t = 0; t <= 1000; t += 16) {
      pendingProbe.tick(t);
    }
    expect(pendingProbe.verdict()).toBe("pending");

    // Verdict locks once settled
    slowProbe.tick(2016);
    slowProbe.tick(2032);
    expect(slowProbe.verdict()).toBe("slow");

    // Ignores non-monotonic, duplicate, and non-finite timestamps
    const noisyProbe = createFpsProbe(1000, 30);
    noisyProbe.tick(Number.NaN);
    noisyProbe.tick(Number.POSITIVE_INFINITY);
    noisyProbe.tick(100);
    noisyProbe.tick(100);
    noisyProbe.tick(50);
    for (let t = 116; t <= 1120; t += 16) {
      noisyProbe.tick(t);
    }
    expect(noisyProbe.verdict()).toBe("ok");
  });

  it("plays the opening once per session and handles null or throwing storage", () => {
    expect(OPENING_KEY).toBe("opening");

    const store = new Map<string, string>();
    const fakeStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    };

    expect(shouldPlayOpening(fakeStorage)).toBe(true);
    expect(store.get(OPENING_KEY)).toBe("1");
    expect(shouldPlayOpening(fakeStorage)).toBe(false);

    expect(shouldPlayOpening(null)).toBe(true);

    const throwingStorage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(() => shouldPlayOpening(throwingStorage)).not.toThrow();
    expect(shouldPlayOpening(throwingStorage)).toBe(true);

    const setOnlyThrowingStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(() => shouldPlayOpening(setOnlyThrowingStorage)).not.toThrow();
    expect(shouldPlayOpening(setOnlyThrowingStorage)).toBe(true);
  });
});
