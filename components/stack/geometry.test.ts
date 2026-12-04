import { describe, expect, it } from "vitest";
import { LAYER_REST_Y, createGlowTexture } from "./geometry";

describe("Stack scene constants and glow texture", () => {
  it("orders rest Y heights top-to-bottom (interface, API, data)", () => {
    expect(LAYER_REST_Y).toHaveLength(3);
    expect(LAYER_REST_Y[0]).toBeGreaterThan(LAYER_REST_Y[1]);
    expect(LAYER_REST_Y[1]).toBeGreaterThan(LAYER_REST_Y[2]);
  });

  it("handles headless environments without a 2D canvas context cleanly", () => {
    const texture = createGlowTexture(64);
    expect(texture).toBeNull();
  });
});
