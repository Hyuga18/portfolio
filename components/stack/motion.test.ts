import { describe, expect, it } from "vitest";
import {
  ACTIVE_GAP,
  OPEN_GAP,
  SPIN_RAD_PER_S,
  damp,
  layerOffset,
} from "./motion";

describe("Stack motion maths", () => {
  it("turns once every 90 seconds", () => {
    expect(SPIN_RAD_PER_S * 90).toBeCloseTo(2 * Math.PI, 10);
  });

  it("keeps every layer at rest until the stack opens, even with an active layer", () => {
    for (const layer of [0, 1, 2] as const) {
      expect(layerOffset(layer, false, null)).toBe(0);
      expect(layerOffset(layer, false, 1)).toBe(0);
    }
  });

  it("separates the layers evenly once open", () => {
    expect(layerOffset(0, true, null)).toBeCloseTo(OPEN_GAP);
    expect(layerOffset(1, true, null)).toBeCloseTo(0);
    expect(layerOffset(2, true, null)).toBeCloseTo(-OPEN_GAP);
  });

  it("parts the other layers around the active one without moving it", () => {
    for (const active of [0, 1, 2] as const) {
      expect(layerOffset(active, true, active)).toBeCloseTo(
        layerOffset(active, true, null),
      );
    }
    expect(layerOffset(0, true, 1)).toBeCloseTo(OPEN_GAP + ACTIVE_GAP);
    expect(layerOffset(2, true, 1)).toBeCloseTo(-OPEN_GAP - ACTIVE_GAP);
    expect(layerOffset(1, true, 0)).toBeCloseTo(-ACTIVE_GAP);
    expect(layerOffset(1, true, 2)).toBeCloseTo(ACTIVE_GAP);
  });

  it("applies framerate-independent exponential damping", () => {
    const oneStep = damp(0, 1, 4, 0.1);
    const twoSteps = damp(damp(0, 1, 4, 0.05), 1, 4, 0.05);
    expect(oneStep).toBeCloseTo(twoSteps, 6);
    expect(damp(0.4, 1, 4, 0)).toBe(0.4);
  });
});
