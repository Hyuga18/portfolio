import * as THREE from "three";

export const LAYER_REST_Y = [1.05, 0, -1.02] as const;

export const INTERFACE_PANES = [
  { name: "sidebar", width: 0.62, depth: 2.02, height: 0.07, x: -0.74, z: 0 },
  { name: "main", width: 1.34, depth: 1.18, height: 0.07, x: 0.36, z: -0.42 },
  { name: "detail", width: 1.34, depth: 0.68, height: 0.07, x: 0.36, z: 0.67 },
] as const;

export const API_PORT_TRANSFORMS = [
  { position: [1.2, 0, 0] as const, rotation: [0, 0, Math.PI / 2] as const },
  { position: [-1.2, 0, 0] as const, rotation: [0, 0, Math.PI / 2] as const },
  { position: [0, 0, 1.2] as const, rotation: [Math.PI / 2, 0, 0] as const },
  { position: [0, 0, -1.2] as const, rotation: [Math.PI / 2, 0, 0] as const },
] as const;

export const DATA_DISC_Y_OFFSETS = [-0.22, 0, 0.22] as const;

const EDGE_THRESHOLD_DEG = 26;

export function createRoundedRectShape(
  width: number,
  depth: number,
  radius: number,
): THREE.Shape {
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.max(0, Math.min(radius, hw, hd));

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  return shape;
}

export function createRoundedSlabGeometry(
  width: number,
  depth: number,
  height: number,
  cornerRadius: number,
  bevel: number,
): THREE.ExtrudeGeometry {
  const safeBevel = Math.min(bevel, height / 3, width / 4, depth / 4);
  const innerWidth = Math.max(0.01, width - safeBevel * 2);
  const innerDepth = Math.max(0.01, depth - safeBevel * 2);
  const innerRadius = Math.max(0.01, cornerRadius - safeBevel);
  const extrudeDepth = Math.max(0.01, height - safeBevel * 2);

  const shape = createRoundedRectShape(innerWidth, innerDepth, innerRadius);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: safeBevel > 0,
    bevelThickness: safeBevel,
    bevelSize: safeBevel,
    bevelSegments: 2,
    curveSegments: 16,
  });

  geometry.rotateX(-Math.PI / 2);
  geometry.center();
  return geometry;
}

export function createBeveledDiscGeometry(
  radius: number,
  height: number,
  bevel = 0.02,
  segments = 48,
): THREE.LatheGeometry {
  const hh = height / 2;
  const safeBevel = Math.min(bevel, hh * 0.4, radius * 0.1);
  const profile = [
    new THREE.Vector2(0, -hh),
    new THREE.Vector2(radius - safeBevel, -hh),
    new THREE.Vector2(radius, -hh + safeBevel),
    new THREE.Vector2(radius, hh - safeBevel),
    new THREE.Vector2(radius - safeBevel, hh),
    new THREE.Vector2(0, hh),
  ];
  return new THREE.LatheGeometry(profile, segments);
}

export type StackGeometries = {
  interfacePlate: THREE.ExtrudeGeometry;
  interfacePlateEdges: THREE.EdgesGeometry;
  interfacePanes: THREE.ExtrudeGeometry[];
  interfacePaneEdges: THREE.EdgesGeometry[];
  apiPlate: THREE.ExtrudeGeometry;
  apiPlateEdges: THREE.EdgesGeometry;
  apiPort: THREE.CylinderGeometry;
  apiPortEdges: THREE.EdgesGeometry;
  apiRing: THREE.TorusGeometry;
  dataDisc: THREE.LatheGeometry;
  dataDiscEdges: THREE.EdgesGeometry;
  dispose: () => void;
};

export function createStackGeometries(): StackGeometries {
  const interfacePlate = createRoundedSlabGeometry(2.6, 2.6, 0.16, 0.24, 0.025);
  const interfacePlateEdges = new THREE.EdgesGeometry(
    interfacePlate,
    EDGE_THRESHOLD_DEG,
  );

  const interfacePanes = INTERFACE_PANES.map((pane) =>
    createRoundedSlabGeometry(pane.width, pane.depth, pane.height, 0.08, 0.012),
  );
  const interfacePaneEdges = interfacePanes.map(
    (geo) => new THREE.EdgesGeometry(geo, EDGE_THRESHOLD_DEG),
  );

  const apiPlate = createRoundedSlabGeometry(2.3, 2.3, 0.3, 0.22, 0.03);
  const apiPlateEdges = new THREE.EdgesGeometry(apiPlate, EDGE_THRESHOLD_DEG);

  const apiPort = new THREE.CylinderGeometry(0.11, 0.11, 0.26, 20);
  const apiPortEdges = new THREE.EdgesGeometry(apiPort, EDGE_THRESHOLD_DEG);

  const apiRing = new THREE.TorusGeometry(0.58, 0.055, 16, 48);

  const dataDisc = createBeveledDiscGeometry(1.15, 0.14, 0.02, 48);
  const dataDiscEdges = new THREE.EdgesGeometry(dataDisc, EDGE_THRESHOLD_DEG);

  const allGeometries: THREE.BufferGeometry[] = [
    interfacePlate,
    interfacePlateEdges,
    ...interfacePanes,
    ...interfacePaneEdges,
    apiPlate,
    apiPlateEdges,
    apiPort,
    apiPortEdges,
    apiRing,
    dataDisc,
    dataDiscEdges,
  ];

  return {
    interfacePlate,
    interfacePlateEdges,
    interfacePanes,
    interfacePaneEdges,
    apiPlate,
    apiPlateEdges,
    apiPort,
    apiPortEdges,
    apiRing,
    dataDisc,
    dataDiscEdges,
    dispose() {
      for (const geo of allGeometries) {
        geo.dispose();
      }
    },
  };
}

export function createGlowTexture(size = 128): THREE.CanvasTexture | null {
  if (typeof document === "undefined") {
    return null;
  }
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }

  const half = size / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  gradient.addColorStop(0.28, "rgba(255, 255, 255, 0.45)");
  gradient.addColorStop(0.62, "rgba(255, 255, 255, 0.12)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
