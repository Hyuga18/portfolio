import { describe, expect, it } from "vitest";
import {
  OPENING,
  SPIN_RAD_PER_S,
  damp,
  layerDrop,
  photoProgress,
  typeProgress,
} from "./motion";

describe("Stack motion maths", () => {
  it("exposes expected opening durations and spin rate", () => {
    expect(OPENING).toEqual({ desktop: 2.0, mobile: 1.2 });
    expect(SPIN_RAD_PER_S).toBeCloseTo((2 * Math.PI) / 90, 10);
  });

  it("drops data (layer 2) first, then API (layer 1), then interface (layer 0)", () => {
    expect(layerDrop(0, 2, 2)).toBe(0);
    expect(layerDrop(2, 0, 2)).toBe(1);
    expect(layerDrop(0.3, 2, 2)).toBeGreaterThan(layerDrop(0.3, 0, 2));
    expect(layerDrop(0.3, 2, 2)).toBeGreaterThan(layerDrop(0.3, 1, 2));
    expect(layerDrop(0.3, 1, 2)).toBeGreaterThan(layerDrop(0.3, 0, 2));

    // Stagger starts: layer 2 at 0, layer 1 at 0.11 * total, layer 0 at 0.22 * total
    expect(layerDrop(0.22, 1, 2)).toBe(0);
    expect(layerDrop(0.44, 0, 2)).toBe(0);
    // Duration 0.35 * total with ease-out cubic: midpoint (0.5) -> 1 - 0.5^3 = 0.875
    expect(layerDrop(0.35, 2, 2)).toBeCloseTo(0.875, 5);
    expect(layerDrop(0.7, 2, 2)).toBe(1);
    expect(layerDrop(0.92, 1, 2)).toBe(1);
    expect(layerDrop(1.14, 0, 2)).toBe(1);
  });

  it("clamps layerDrop, photoProgress, and typeProgress safely outside [0, total]", () => {
    expect(layerDrop(-1, 2, 2)).toBe(0);
    expect(layerDrop(5, 0, 2)).toBe(1);
    expect(layerDrop(0, 2, 0)).toBe(1);

    expect(photoProgress(1.0, 2)).toBe(0);
    expect(photoProgress(1.16, 2)).toBe(0);
    expect(photoProgress(1.5, 2)).toBeGreaterThan(0);
    expect(photoProgress(1.5, 2)).toBeLessThan(1);
    expect(photoProgress(2, 2)).toBe(1);
    expect(photoProgress(4, 2)).toBe(1);
    expect(photoProgress(0, 0)).toBe(1);

    expect(typeProgress(0.89, 2)).toBe(0);
    expect(typeProgress(0.9, 2)).toBe(0);
    expect(typeProgress(1.3, 2)).toBeGreaterThan(0);
    expect(typeProgress(1.3, 2)).toBeLessThan(1);
    expect(typeProgress(2, 2)).toBe(1);
    expect(typeProgress(0, 0)).toBe(1);
  });

  it("applies framerate-independent exponential damping", () => {
    const step = damp(0, 1, 7, 1 / 60);
    expect(step).toBeGreaterThan(0);
    expect(step).toBeLessThan(1);

    expect(damp(0, 1, 7, 10)).toBeGreaterThan(0.999);
    expect(damp(0.25, 1, 7, 0)).toBe(0.25);
    expect(damp(0.25, 1, 7, -1)).toBe(0.25);

    // Two half-steps equal one full step
    const full = damp(0, 1, 4, 1 / 30);
    const half1 = damp(0, 1, 4, 1 / 60);
    const half2 = damp(half1, 1, 4, 1 / 60);
    expect(half2).toBeCloseTo(full, 10);
  });
});
