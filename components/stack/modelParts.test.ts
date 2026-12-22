import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  STACK_MODEL_URLS,
  classifyPartRole,
  extractModelParts,
  loadStackModelParts,
} from "./modelParts";

type GltfJson = {
  extensionsRequired?: string[];
  extensionsUsed?: string[];
  nodes?: Array<{ name?: string; mesh?: number }>;
  meshes?: Array<{
    name?: string;
    primitives: Array<{
      attributes: Record<string, number>;
    }>;
  }>;
  accessors?: Array<{
    bufferView: number;
    byteOffset?: number;
    count: number;
    min?: number[];
    max?: number[];
  }>;
  bufferViews?: Array<{
    byteOffset?: number;
    byteLength: number;
    byteStride?: number;
  }>;
};

function readGlb(filePath: string): { json: GltfJson; bin: Buffer } {
  const buf = fs.readFileSync(filePath);
  expect(buf.subarray(0, 4).toString("ascii")).toBe("glTF");
  expect(buf.readUInt32LE(4)).toBe(2);

  const jsonLen = buf.readUInt32LE(12);
  expect(buf.readUInt32LE(16)).toBe(0x4e4f534a); // JSON chunk
  const json = JSON.parse(
    buf.subarray(20, 20 + jsonLen).toString("utf8"),
  ) as GltfJson;

  const binOffset = 20 + jsonLen;
  const binLen = buf.readUInt32LE(binOffset);
  expect(buf.readUInt32LE(binOffset + 4)).toBe(0x004e4942); // BIN chunk
  const bin = buf.subarray(binOffset + 8, binOffset + 8 + binLen);

  return { json, bin };
}

function makeFakeGltf(meshName?: string): GLTF {
  const scene = new THREE.Group();
  if (meshName) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    mesh.name = meshName;
    scene.add(mesh);
  }
  return { scene } as unknown as GLTF;
}

describe("Stack GLB model helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads the material role from the end of the mesh name", () => {
    expect(classifyPartRole("api_gold")).toBe("gold");
    expect(classifyPartRole("DATA_PLATTER")).toBe("platter");
    expect(classifyPartRole("interface_screen")).toBe("screen");
    expect(classifyPartRole("unnamed_mesh")).toBe("black");
  });

  it("extracts mesh parts with baked world transforms without mutating source nodes", () => {
    const root = new THREE.Group();
    const childGroup = new THREE.Group();
    childGroup.position.set(1, 2, 3);
    childGroup.scale.set(2, 2, 2);

    const bodyGeo = new THREE.BoxGeometry(1, 1, 1);
    const accentGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const bodyMesh = new THREE.Mesh(bodyGeo);
    bodyMesh.name = "data_casting";
    bodyMesh.position.set(0.5, 0, 0);

    const accentMesh = new THREE.Mesh(accentGeo);
    accentMesh.name = "data_copper";

    const helperNode = new THREE.Object3D();
    helperNode.name = "ignored_empty";

    childGroup.add(bodyMesh, helperNode);
    root.add(childGroup, accentMesh);

    const parts = extractModelParts(root);
    expect(parts).toHaveLength(2);

    const extractedBody = parts.find((p) => p.name === "data_casting");
    expect(extractedBody?.role).toBe("casting");
    expect(extractedBody?.geometry).toBe(bodyGeo);
    expect(extractedBody?.position.toArray()).toEqual([2, 2, 3]);
    expect(extractedBody?.scale.toArray()).toEqual([2, 2, 2]);

    const extractedAccent = parts.find((p) => p.name === "data_copper");
    expect(extractedAccent?.role).toBe("copper");
    expect(extractedAccent?.geometry).toBe(accentGeo);
    expect(extractedAccent?.position.toArray()).toEqual([0, 0, 0]);

    expect(bodyMesh.position.toArray()).toEqual([0.5, 0, 0]);
    bodyGeo.dispose();
    accentGeo.dispose();
  });

  it("deduplicates concurrent loads, evicts failed fetches, and rejects empty GLBs", async () => {
    const spy = vi.spyOn(GLTFLoader.prototype, "loadAsync");

    // 1. Concurrent deduplication
    const fakeGltf = makeFakeGltf("api_pcb");
    spy.mockResolvedValueOnce(fakeGltf);
    const [first, second] = await Promise.all([
      loadStackModelParts("/models/__test-dedupe.glb"),
      loadStackModelParts("/models/__test-dedupe.glb"),
    ]);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(first).toBe(second);
    expect(first[0]?.name).toBe("api_pcb");

    // 2. Cache eviction on failure allows a subsequent retry to succeed
    spy.mockRejectedValueOnce(new Error("network down"));
    await expect(
      loadStackModelParts("/models/__test-evict.glb"),
    ).rejects.toThrow("network down");

    const retryGltf = makeFakeGltf("api_gold");
    spy.mockResolvedValueOnce(retryGltf);
    const recovered = await loadStackModelParts("/models/__test-evict.glb");
    expect(recovered[0]?.role).toBe("gold");

    // 3. Empty GLB rejects and evicts cache
    spy.mockResolvedValueOnce(makeFakeGltf());
    await expect(
      loadStackModelParts("/models/__test-empty.glb"),
    ).rejects.toThrow(/No meshes found/);

    for (const part of [...first, ...recovered]) {
      part.geometry.dispose();
    }
  });

  it("rejects remote, traversal, and non-glb URLs before invoking GLTFLoader", async () => {
    const spy = vi.spyOn(GLTFLoader.prototype, "loadAsync");

    for (const badUrl of [
      "https://evil.example/models/stack.glb",
      "//evil.example/models/stack.glb",
      "/models/../secret.glb",
      "/models/stack.gltf",
      "/other/stack.glb",
      "data:model/gltf-binary;base64,AAAA",
    ]) {
      await expect(loadStackModelParts(badUrl)).rejects.toThrow(
        /Invalid Stack model URL/,
      );
    }

    expect(spy).not.toHaveBeenCalled();
  });

  it.each([
    {
      layer: "interface" as const,
      expectedNames: [
        "interface_aluminium",
        "interface_black",
        "interface_glass",
        "interface_lens",
        "interface_screen",
        "interface_steel",
      ],
      bodyName: "interface_aluminium",
      expectedWidth: 3.1,
      expectedDepth: 2.04,
      expectedHeight: 0.12,
    },
    {
      layer: "api" as const,
      expectedNames: [
        "api_aluminium",
        "api_black",
        "api_board",
        "api_ceramic",
        "api_chip",
        "api_chipmark",
        "api_ferrite",
        "api_gold",
        "api_pcb",
        "api_spreader",
        "api_steel",
        "api_substrate",
        "api_tin",
      ],
      bodyName: "api_pcb",
      expectedWidth: 3.0,
      expectedDepth: 1.92,
      expectedHeight: 0.07,
    },
    {
      layer: "data" as const,
      expectedNames: [
        "data_aluminium",
        "data_black",
        "data_casting",
        "data_chip",
        "data_chipmark",
        "data_copper",
        "data_flex",
        "data_gold",
        "data_platter",
        "data_steel",
      ],
      bodyName: "data_casting",
      expectedWidth: 3.04,
      expectedDepth: 2.0,
      expectedHeight: 0.42,
    },
  ])(
    "ships a valid, Draco-free Blender $layer GLB with unit normals and spec bounds",
    ({
      layer,
      expectedNames,
      bodyName,
      expectedWidth,
      expectedDepth,
      expectedHeight,
    }) => {
      const glbPath = path.join(
        process.cwd(),
        "public",
        STACK_MODEL_URLS[layer].replace(/^\/+/, ""),
      );
      expect(fs.existsSync(glbPath)).toBe(true);

      const stat = fs.statSync(glbPath);
      expect(stat.size).toBeGreaterThan(10_000);
      expect(stat.size).toBeLessThan(500_000);

      const { json, bin } = readGlb(glbPath);
      expect(json.extensionsRequired ?? []).toEqual([]);

      const nodeNames = (json.nodes ?? []).map((n) => n.name).sort();
      expect(nodeNames).toEqual(expectedNames);

      const meshNames = (json.meshes ?? []).map((m) => m.name).sort();
      expect(meshNames).toEqual(expectedNames);

      const bodyMesh = json.meshes?.find((m) => m.name === bodyName);
      expect(bodyMesh).toBeDefined();
      const posAccessor =
        json.accessors?.[bodyMesh!.primitives[0]!.attributes.POSITION!];
      expect(posAccessor?.min).toBeDefined();
      expect(posAccessor?.max).toBeDefined();
      const width = posAccessor!.max![0]! - posAccessor!.min![0]!;
      const height = posAccessor!.max![1]! - posAccessor!.min![1]!;
      const depth = posAccessor!.max![2]! - posAccessor!.min![2]!;
      expect(width).toBeCloseTo(expectedWidth, 1);
      expect(depth).toBeCloseTo(expectedDepth, 1);
      expect(height).toBeCloseTo(expectedHeight, 1);

      for (const mesh of json.meshes ?? []) {
        const normIdx = mesh.primitives[0]!.attributes.NORMAL;
        expect(normIdx).toBeDefined();
        const normAcc = json.accessors![normIdx!]!;
        const bv = json.bufferViews![normAcc.bufferView]!;
        const stride = bv.byteStride ?? 12;
        const base = (bv.byteOffset ?? 0) + (normAcc.byteOffset ?? 0);
        for (let i = 0; i < normAcc.count; i += 1) {
          const nx = bin.readFloatLE(base + i * stride);
          const ny = bin.readFloatLE(base + i * stride + 4);
          const nz = bin.readFloatLE(base + i * stride + 8);
          const len = Math.hypot(nx, ny, nz);
          expect(Number.isFinite(len)).toBe(true);
          expect(len).toBeCloseTo(1, 3);
        }
      }
    },
  );
});
