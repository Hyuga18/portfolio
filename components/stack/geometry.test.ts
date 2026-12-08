import { describe, expect, it } from "vitest";
import { LAYER_REST_Y } from "./geometry";

describe("Stack scene constants", () => {
  it("orders rest Y heights top-to-bottom (interface, API, data)", () => {
    expect(LAYER_REST_Y).toHaveLength(3);
    expect(LAYER_REST_Y[0]).toBeGreaterThan(LAYER_REST_Y[1]);
    expect(LAYER_REST_Y[1]).toBeGreaterThan(LAYER_REST_Y[2]);
  });
});
