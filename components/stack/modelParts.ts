import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/** Mesh names end in their material, e.g. "api_gold" (see scripts/blender/build_stack.py). */
export const STACK_PART_ROLES = [
  "aluminium",
  "steel",
  "casting",
  "platter",
  "spreader",
  "copper",
  "gold",
  "tin",
  "glass",
  "screen",
  "lens",
  "pcb",
  "board",
  "substrate",
  "chip",
  "chipmark",
  "ferrite",
  "ceramic",
  "flex",
  "black",
] as const;

export type StackPartRole = (typeof STACK_PART_ROLES)[number];

export type StackModelPart = {
  name: string;
  role: StackPartRole;
  geometry: THREE.BufferGeometry;
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  scale: THREE.Vector3;
};

export const STACK_MODEL_URLS = {
  interface: "/models/stack-interface.glb",
  api: "/models/stack-api.glb",
  data: "/models/stack-data.glb",
} as const;

export type StackLayerModels = {
  interface: StackModelPart[];
  api: StackModelPart[];
  data: StackModelPart[];
};

export function classifyPartRole(name: string): StackPartRole {
  const suffix = name.trim().toLowerCase().split("_").at(-1);
  return STACK_PART_ROLES.find((role) => role === suffix) ?? "black";
}

export function extractModelParts(root: THREE.Object3D): StackModelPart[] {
  root.updateWorldMatrix(true, true);
  const parts: StackModelPart[] = [];

  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh) || !node.geometry) {
      return;
    }

    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    node.matrixWorld.decompose(position, quaternion, scale);

    parts.push({
      name: node.name || `part_${parts.length}`,
      role: classifyPartRole(node.name),
      geometry: node.geometry,
      position,
      quaternion,
      scale,
    });
  });

  return parts;
}

const SAFE_STACK_MODEL_URL = /^\/models\/[a-zA-Z0-9._-]+\.glb$/;

const partsCache = new Map<string, Promise<StackModelPart[]>>();

export function loadStackModelParts(url: string): Promise<StackModelPart[]> {
  if (!SAFE_STACK_MODEL_URL.test(url) || url.includes("..")) {
    return Promise.reject(new Error(`Invalid Stack model URL: ${url}`));
  }

  const cached = partsCache.get(url);
  if (cached) {
    return cached;
  }

  // Standard GLTFLoader without DRACOLoader keeps all model loading 100% first-party.
  const loader = new GLTFLoader();
  const pending = loader
    .loadAsync(url)
    .then((gltf) => {
      const parts = extractModelParts(gltf.scene);
      if (parts.length === 0) {
        throw new Error(`No meshes found in Stack GLB: ${url}`);
      }
      return parts;
    })
    .catch((error) => {
      partsCache.delete(url);
      throw error;
    });

  partsCache.set(url, pending);
  return pending;
}
