export const OPENING_KEY = "opening";

export type StillEnv = {
  reducedMotion: boolean;
  webgl: boolean;
  deviceMemory?: number;
};

export type FpsVerdict = "pending" | "ok" | "slow";

export type FpsProbe = {
  tick(now: number): void;
  verdict(): FpsVerdict;
};

export function shouldUseStill(env: StillEnv): boolean {
  if (env.reducedMotion || !env.webgl) {
    return true;
  }
  return env.deviceMemory !== undefined && env.deviceMemory <= 2;
}

export function createFpsProbe(durationMs = 2000, minFps = 30): FpsProbe {
  let startTime: number | null = null;
  let lastTime: number | null = null;
  let frameCount = 0;
  let result: FpsVerdict = "pending";

  return {
    tick(now: number) {
      if (result !== "pending" || !Number.isFinite(now)) {
        return;
      }
      if (startTime === null) {
        startTime = now;
        lastTime = now;
        return;
      }
      if (lastTime !== null && now <= lastTime) {
        return;
      }
      lastTime = now;
      frameCount += 1;

      const elapsed = now - startTime;
      if (elapsed >= durationMs) {
        const fps = elapsed > 0 ? (frameCount / elapsed) * 1000 : 0;
        result = fps >= minFps ? "ok" : "slow";
      }
    },
    verdict() {
      return result;
    },
  };
}

export function shouldPlayOpening(
  storage: Pick<Storage, "getItem" | "setItem"> | null,
): boolean {
  if (!storage) {
    return true;
  }
  try {
    if (storage.getItem(OPENING_KEY) === "1") {
      return false;
    }
    storage.setItem(OPENING_KEY, "1");
    return true;
  } catch {
    return true;
  }
}
