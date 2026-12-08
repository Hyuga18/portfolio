"use client";

import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Environment, Lightformer } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ResolvedTheme } from "@/lib/theme";
import { LAYER_REST_Y } from "./geometry";
import {
  STACK_MODEL_URLS,
  loadStackModelParts,
  type StackLayerModels,
  type StackModelPart,
  type StackPartRole,
} from "./modelParts";
import {
  LAYER_DROP_HEIGHT,
  SPIN_RAD_PER_S,
  damp,
  layerDrop,
} from "./motion";

export type StackSceneProps = {
  theme: ResolvedTheme;
  openingT: number;
  opening: number;
  pointer: { x: number; y: number };
  reducedMotion: boolean;
  onReady?: () => void;
  onError?: () => void;
};

type RoleMaterials = Record<StackPartRole, THREE.Material>;

const MODEL_EDGE_THRESHOLD_DEG = 34;

type ThemePalette = {
  accent: string;
  bg: string;
};

const FALLBACK_PALETTE: Record<ResolvedTheme, ThemePalette> = {
  light: { accent: "#1a5968", bg: "#dedad3" },
  dark: { accent: "#5fc6dc", bg: "#0d0e0e" },
};

const BASE_ROTATION_X = 0.42;
const BASE_ROTATION_Y = -0.52;
const POINTER_DAMP_LAMBDA = 4;
const MAX_TILT_Y = 0.3;
const MAX_TILT_X = 0.1;

function clampPointer(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-1, Math.min(1, value));
}

function readThemePalette(theme: ResolvedTheme): ThemePalette {
  const fallback = FALLBACK_PALETTE[theme];
  if (typeof document === "undefined" || typeof getComputedStyle !== "function") {
    return fallback;
  }
  const root = document.documentElement;
  if (root.dataset.theme && root.dataset.theme !== theme) {
    return fallback;
  }
  const styles = getComputedStyle(root);
  const accent = styles.getPropertyValue("--accent").trim() || fallback.accent;
  const bg = styles.getPropertyValue("--bg").trim() || fallback.bg;
  return { accent, bg };
}

function getLayerY(
  layer: 0 | 1 | 2,
  openingT: number,
  opening: number,
  reducedMotion: boolean,
): number {
  const progress = reducedMotion ? 1 : layerDrop(openingT, layer, opening);
  return LAYER_REST_Y[layer] + (1 - progress) * LAYER_DROP_HEIGHT;
}

// Soft, neutral studio light: enough to model the matte forms, no coloured spill.
const StackEnvironment = memo(function StackEnvironment({
  theme,
}: {
  theme: ResolvedTheme;
}) {
  const isDark = theme === "dark";
  return (
    <Environment key={theme} resolution={64} frames={1}>
      <Lightformer
        form="rect"
        intensity={isDark ? 0.9 : 1.4}
        color="#fbf6ee"
        position={[0, 6, 3]}
        rotation={[Math.PI / 2.6, 0, 0]}
        scale={[10, 6, 1]}
      />
      <Lightformer
        form="rect"
        intensity={isDark ? 0.3 : 0.5}
        color="#e9e3d9"
        position={[-6, -2, 4]}
        rotation={[0, Math.PI / 3, 0]}
        scale={[8, 6, 1]}
      />
    </Environment>
  );
});

const StackLayerParts = memo(function StackLayerParts({
  parts,
  roleMaterials,
  bodyEdgeMaterial,
}: {
  parts: readonly StackModelPart[];
  roleMaterials: RoleMaterials;
  bodyEdgeMaterial: THREE.LineBasicMaterial;
}) {
  const bodyEdges = useMemo(
    () =>
      parts.map((part) =>
        part.role === "body"
          ? new THREE.EdgesGeometry(part.geometry, MODEL_EDGE_THRESHOLD_DEG)
          : null,
      ),
    [parts],
  );

  useEffect(() => {
    return () => {
      for (const edge of bodyEdges) {
        edge?.dispose();
      }
    };
  }, [bodyEdges]);

  return (
    <>
      {parts.map((part, idx) => (
        <group
          key={`${part.name}-${idx}`}
          position={part.position}
          quaternion={part.quaternion}
          scale={part.scale}
        >
          <mesh
            geometry={part.geometry}
            material={roleMaterials[part.role]}
          />
          {bodyEdges[idx] && (
            <lineSegments
              geometry={bodyEdges[idx]}
              material={bodyEdgeMaterial}
            />
          )}
        </group>
      ))}
    </>
  );
});

function ModelReadySignal({ onReady }: { onReady?: () => void }) {
  const onReadyRef = useRef(onReady);
  const framesRef = useRef(0);
  const firedRef = useRef(false);

  useLayoutEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useFrame(() => {
    if (firedRef.current) {
      return;
    }
    framesRef.current += 1;
    if (framesRef.current >= 2) {
      firedRef.current = true;
      onReadyRef.current?.();
    }
  });

  return null;
}

export function StackScene({
  theme,
  openingT,
  opening,
  pointer,
  reducedMotion,
  onReady,
  onError,
}: StackSceneProps) {
  const isDark = theme === "dark";
  const palette = useMemo(() => readThemePalette(theme), [theme]);

  const [models, setModels] = useState<StackLayerModels | null>(null);
  const onErrorRef = useRef(onError);
  useLayoutEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      loadStackModelParts(STACK_MODEL_URLS.interface),
      loadStackModelParts(STACK_MODEL_URLS.api),
      loadStackModelParts(STACK_MODEL_URLS.data),
    ])
      .then(([interfaceParts, apiParts, dataParts]) => {
        if (!cancelled) {
          setModels({
            interface: interfaceParts,
            api: apiParts,
            data: dataParts,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          onErrorRef.current?.();
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Matte, in the palette: unglazed ceramic in light mode, graphite in dark mode.
  // No transmission, clearcoat or emissive, so nothing glows and the pass stays cheap.
  const materials = useMemo(() => {
    const lightBody = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e9e5de"),
      roughness: 0.9,
      metalness: 0,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });

    const lightInset = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#c4bdb2"),
      roughness: 0.95,
      metalness: 0,
    });

    const lightAccent = new THREE.MeshStandardMaterial({
      color: new THREE.Color(FALLBACK_PALETTE.light.accent),
      roughness: 0.8,
      metalness: 0,
    });

    const darkBody = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#4a4d4f"),
      roughness: 0.88,
      metalness: 0,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });

    const darkInset = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#2c2f30"),
      roughness: 0.95,
      metalness: 0,
    });

    const darkAccent = new THREE.MeshStandardMaterial({
      color: new THREE.Color(FALLBACK_PALETTE.dark.accent),
      roughness: 0.85,
      metalness: 0,
    });

    const lightModelEdges = new THREE.LineBasicMaterial({
      color: new THREE.Color("#0a0a0a"),
      transparent: true,
      opacity: 0.12,
    });

    const darkModelEdges = new THREE.LineBasicMaterial({
      color: new THREE.Color("#e7e3dc"),
      transparent: true,
      opacity: 0.1,
    });

    return {
      lightBody,
      lightInset,
      lightAccent,
      darkBody,
      darkInset,
      darkAccent,
      lightModelEdges,
      darkModelEdges,
    };
  }, []);

  useEffect(() => {
    return () => {
      for (const material of Object.values(materials)) {
        material.dispose();
      }
    };
  }, [materials]);

  useLayoutEffect(() => {
    const accent = new THREE.Color(palette.accent);
    if (isDark) {
      // Knock the bright dark-mode teal back toward the graphite body so it reads as paint, not light.
      materials.darkAccent.color.copy(accent).lerp(materials.darkBody.color, 0.45);
    } else {
      materials.lightAccent.color.copy(accent);
    }
  }, [isDark, materials, palette.accent]);

  const rootRef = useRef<THREE.Group>(null);
  const spinRef = useRef(0);
  const tiltXRef = useRef(0);
  const tiltYRef = useRef(0);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (reducedMotion) {
      root.rotation.set(BASE_ROTATION_X, BASE_ROTATION_Y, 0);
    } else {
      root.rotation.set(
        BASE_ROTATION_X + tiltXRef.current,
        BASE_ROTATION_Y + spinRef.current + tiltYRef.current,
        0,
      );
    }
  }, [reducedMotion]);

  useFrame((_, delta) => {
    const dt = Math.min(Math.max(delta, 0), 0.1);
    const root = rootRef.current;
    if (!root) return;

    if (reducedMotion) {
      root.rotation.x = BASE_ROTATION_X;
      root.rotation.y = BASE_ROTATION_Y;
      return;
    }

    if (openingT >= opening) {
      spinRef.current += SPIN_RAD_PER_S * dt;
    }

    const targetTiltY = clampPointer(pointer.x) * MAX_TILT_Y;
    const targetTiltX = clampPointer(pointer.y) * MAX_TILT_X;

    tiltXRef.current = damp(tiltXRef.current, targetTiltX, POINTER_DAMP_LAMBDA, dt);
    tiltYRef.current = damp(tiltYRef.current, targetTiltY, POINTER_DAMP_LAMBDA, dt);

    root.rotation.x = BASE_ROTATION_X + tiltXRef.current;
    root.rotation.y = BASE_ROTATION_Y + spinRef.current + tiltYRef.current;
  });

  const modelEdgeMaterial = isDark
    ? materials.darkModelEdges
    : materials.lightModelEdges;
  const roleMaterials = useMemo<RoleMaterials>(
    () =>
      isDark
        ? {
            body: materials.darkBody,
            inset: materials.darkInset,
            accent: materials.darkAccent,
          }
        : {
            body: materials.lightBody,
            inset: materials.lightInset,
            accent: materials.lightAccent,
          },
    [isDark, materials],
  );

  return (
    <>
      <StackEnvironment theme={theme} />

      <ambientLight intensity={isDark ? 0.45 : 0.55} />
      <directionalLight
        position={[4.5, 7, 5]}
        intensity={isDark ? 1.6 : 1.9}
        color="#fff7ec"
      />
      <directionalLight
        position={[-5, 2, -4]}
        intensity={isDark ? 0.35 : 0.45}
        color={isDark ? "#a8a39b" : palette.bg}
      />

      <group ref={rootRef}>
        {models && (
          <>
            {/* Layer 0: Interface (top — Blender GLB) */}
            <group position={[0, getLayerY(0, openingT, opening, reducedMotion), 0]}>
              <StackLayerParts
                parts={models.interface}
                roleMaterials={roleMaterials}
                bodyEdgeMaterial={modelEdgeMaterial}
              />
            </group>

            {/* Layer 1: API (middle — Blender GLB) */}
            <group position={[0, getLayerY(1, openingT, opening, reducedMotion), 0]}>
              <StackLayerParts
                parts={models.api}
                roleMaterials={roleMaterials}
                bodyEdgeMaterial={modelEdgeMaterial}
              />
            </group>

            {/* Layer 2: Data (bottom — Blender GLB) */}
            <group position={[0, getLayerY(2, openingT, opening, reducedMotion), 0]}>
              <StackLayerParts
                parts={models.data}
                roleMaterials={roleMaterials}
                bodyEdgeMaterial={modelEdgeMaterial}
              />
            </group>
            <ModelReadySignal onReady={onReady} />
          </>
        )}
      </group>
    </>
  );
}
