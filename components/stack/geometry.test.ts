import * as THREE from "three";
import { describe, expect, it } from "vitest";
import {
  API_PORT_TRANSFORMS,
  DATA_DISC_Y_OFFSETS,
  INTERFACE_PANES,
  createStackGeometries,
} from "./geometry";

function measureSize(geometry: THREE.BufferGeometry): THREE.Vector3 {
  geometry.computeBoundingBox();
  const size = new THREE.Vector3();
  geometry.boundingBox?.getSize(size);
  return size;
}

describe("Stack geometries", () => {
  it("builds the three layers with spec dimensions and disposes cleanly", () => {
    const stack = createStackGeometries();

    const interfaceSize = measureSize(stack.interfacePlate);
    expect(interfaceSize.x).toBeCloseTo(2.6, 2);
    expect(interfaceSize.y).toBeCloseTo(0.16, 2);
    expect(interfaceSize.z).toBeCloseTo(2.6, 2);
    expect(stack.interfacePanes).toHaveLength(INTERFACE_PANES.length);
    expect(stack.interfacePanes).toHaveLength(3);

    const apiSize = measureSize(stack.apiPlate);
    expect(apiSize.x).toBeCloseTo(2.3, 2);
    expect(apiSize.y).toBeCloseTo(0.3, 2);
    expect(apiSize.z).toBeCloseTo(2.3, 2);
    expect(API_PORT_TRANSFORMS).toHaveLength(4);

    const discSize = measureSize(stack.dataDisc);
    expect(discSize.x).toBeCloseTo(2.3, 1);
    expect(discSize.z).toBeCloseTo(2.3, 1);
    expect(discSize.y).toBeCloseTo(0.14, 2);
    expect(DATA_DISC_Y_OFFSETS).toHaveLength(3);

    expect(stack.interfacePlateEdges.attributes.position.count).toBeGreaterThan(
      0,
    );
    expect(stack.apiPlateEdges.attributes.position.count).toBeGreaterThan(0);
    expect(stack.apiPortEdges.attributes.position.count).toBeGreaterThan(0);
    expect(stack.dataDiscEdges.attributes.position.count).toBeGreaterThan(0);

    // LatheGeometry keeps analytical unit normals at poles and seam (no zero-length normals)
    const normals = stack.dataDisc.attributes.normal;
    expect(normals.count).toBeGreaterThan(0);
    for (let i = 0; i < normals.count; i += 1) {
      const len = Math.hypot(normals.getX(i), normals.getY(i), normals.getZ(i));
      expect(len).toBeCloseTo(1, 3);
    }

    expect(() => stack.dispose()).not.toThrow();
  });
});
