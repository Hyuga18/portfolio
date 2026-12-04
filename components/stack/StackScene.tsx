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
import { LAYER_REST_Y, createGlowTexture } from "./geometry";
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

const StackEnvironment = memo(function StackEnvironment({
  theme,
  accent,
}: {
  theme: ResolvedTheme;
  accent: string;
}) {
  const isDark = theme === "dark";
  return (
    <Environment key={theme} resolution={64} frames={1}>
      <Lightformer
        form="rect"
        intensity={isDark ? 0.65 : 2.6}
        color={isDark ? "#9ec8d1" : "#ffffff"}
        position={[0, 6, 3]}
        rotation={[Math.PI / 2.6, 0, 0]}
        scale={[10, 6, 1]}
      />
      <Lightformer
        form="rect"
        intensity={isDark ? 1.15 : 1.5}
        color={accent}
        position={[6, 1, -2]}
        rotation={[0, -Math.PI / 2, 0]}
        scale={[6, 6, 1]}
      />
      <Lightformer
        form="rect"
        intensity={isDark ? 0.25 : 0.9}
        color={isDark ? "#1a2426" : "#ebe6dd"}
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

  const glowTexture = useMemo(() => createGlowTexture(128), []);
  useEffect(() => () => glowTexture?.dispose(), [glowTexture]);

  const materials = useMemo(() => {
    const lightGlass = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#dce9eb"),
      transmission: 0.42,
      thickness: 0.55,
      ior: 1.46,
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.18,
      attenuationColor: new THREE.Color(FALLBACK_PALETTE.light.accent),
      attenuationDistance: 4.5,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });

    const lightInset = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#b4c9cd"),
      roughness: 0.36,
      metalness: 0.12,
      clearcoat: 0.45,
      clearcoatRoughness: 0.28,
    });

    const lightAccent = new THREE.MeshStandardMaterial({
      color: new THREE.Color(FALLBACK_PALETTE.light.accent),
      roughness: 0.32,
      metalness: 0.38,
      emissive: new THREE.Color(FALLBACK_PALETTE.light.accent),
      emissiveIntensity: 0.08,
    });

    const darkBody = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#181b1c"),
      roughness: 0.36,
      metalness: 0.34,
      emissive: new THREE.Color(FALLBACK_PALETTE.dark.accent),
      emissiveIntensity: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });

    const darkInset = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#0e1112"),
      roughness: 0.48,
      metalness: 0.48,
      emissive: new THREE.Color(FALLBACK_PALETTE.dark.accent),
      emissiveIntensity: 0.02,
    });

    const darkAccent = new THREE.MeshStandardMaterial({
      color: new THREE.Color(FALLBACK_PALETTE.dark.accent),
      roughness: 0.25,
      metalness: 0.1,
      emissive: new THREE.Color(FALLBACK_PALETTE.dark.accent),
      emissiveIntensity: 1.25,
      toneMapped: false,
    });

    const darkModelEdges = new THREE.LineBasicMaterial({
      color: new THREE.Color(FALLBACK_PALETTE.dark.accent),
      transparent: true,
      opacity: 0.38,
      toneMapped: false,
    });

    const lightModelEdges = new THREE.LineBasicMaterial({
      color: new THREE.Color(FALLBACK_PALETTE.light.accent),
      transparent: true,
      opacity: 0.14,
    });

    const glow = new THREE.SpriteMaterial({
      map: glowTexture,
      color: new THREE.Color(FALLBACK_PALETTE.dark.accent),
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    return {
      lightGlass,
      lightInset,
      lightAccent,
      darkBody,
      darkInset,
      darkAccent,
      darkModelEdges,
      lightModelEdges,
      glow,
    };
  }, [glowTexture]);

  useEffect(() => {
    return () => {
      materials.lightGlass.dispose();
      materials.lightInset.dispose();
      materials.lightAccent.dispose();
      materials.darkBody.dispose();
      materials.darkInset.dispose();
      materials.darkAccent.dispose();
      materials.darkModelEdges.dispose();
      materials.lightModelEdges.dispose();
      materials.glow.dispose();
    };
  }, [materials]);

  useLayoutEffect(() => {
    const accent = new THREE.Color(palette.accent);
    if (isDark) {
      materials.darkBody.emissive.copy(accent);
      materials.darkInset.emissive.copy(accent);
      materials.darkAccent.color.copy(accent);
      materials.darkAccent.emissive.copy(accent);
      materials.darkModelEdges.color.copy(accent);
      materials.glow.color.copy(accent);
    } else {
      materials.lightGlass.attenuationColor.copy(accent);
      materials.lightAccent.color.copy(accent);
      materials.lightAccent.emissive.copy(accent);
      materials.lightModelEdges.color.copy(accent);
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
            body: materials.lightGlass,
            inset: materials.lightInset,
            accent: materials.lightAccent,
          },
    [isDark, materials],
  );

  return (
    <>
      <StackEnvironment theme={theme} accent={palette.accent} />

      <ambientLight intensity={isDark ? 0.18 : 0.48} />
      <directionalLight
        position={[4.5, 7, 5]}
        intensity={isDark ? 0.9 : 2.25}
        color={isDark ? "#cbe7ed" : "#fffcf6"}
      />
      <directionalLight
        position={[-5, 2, -4]}
        intensity={isDark ? 0.85 : 0.95}
        color={palette.accent}
      />
      <directionalLight
        position={[0, -4, 3]}
        intensity={isDark ? 0.15 : 0.35}
        color={isDark ? palette.accent : palette.bg}
      />

      {glowTexture && (
        <sprite
          visible={isDark}
          position={[0, 0, -1.6]}
          scale={[6.8, 6.8, 1]}
          material={materials.glow}
        />
      )}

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
