"use client";

import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Environment, Lightformer } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ResolvedTheme } from "@/lib/theme";
import {
  API_PORT_TRANSFORMS,
  DATA_DISC_Y_OFFSETS,
  INTERFACE_PANES,
  LAYER_REST_Y,
  createGlowTexture,
  createStackGeometries,
} from "./geometry";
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
};

type ThemePalette = {
  accent: string;
  bg: string;
};

const FALLBACK_PALETTE: Record<ResolvedTheme, ThemePalette> = {
  light: { accent: "#1f6576", bg: "#dedad3" },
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
    <Environment key={theme} resolution={256} frames={1}>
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

export function StackScene({
  theme,
  openingT,
  opening,
  pointer,
  reducedMotion,
}: StackSceneProps) {
  const isDark = theme === "dark";
  const palette = useMemo(() => readThemePalette(theme), [theme]);

  const geometries = useMemo(() => createStackGeometries(), []);
  useEffect(() => () => geometries.dispose(), [geometries]);

  const glowTexture = useMemo(() => createGlowTexture(128), []);
  useEffect(() => () => glowTexture?.dispose(), [glowTexture]);

  const materials = useMemo(() => {
    const lightGlass = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#d6e6e8"),
      transmission: 0.45,
      thickness: 0.55,
      ior: 1.45,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.8,
      clearcoatRoughness: 0.2,
      attenuationColor: new THREE.Color(FALLBACK_PALETTE.light.accent),
      attenuationDistance: 4.5,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });

    const darkBody = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1a1d1e"),
      roughness: 0.42,
      metalness: 0.28,
      emissive: new THREE.Color(FALLBACK_PALETTE.dark.accent),
      emissiveIntensity: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });

    const darkEdges = new THREE.LineBasicMaterial({
      color: new THREE.Color(FALLBACK_PALETTE.dark.accent),
      transparent: true,
      opacity: 0.95,
      toneMapped: false,
    });

    const lightEdges = new THREE.LineBasicMaterial({
      color: new THREE.Color(FALLBACK_PALETTE.light.accent),
      transparent: true,
      opacity: 0.24,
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

    return { lightGlass, darkBody, darkEdges, lightEdges, glow };
  }, [glowTexture]);

  useEffect(() => {
    return () => {
      materials.lightGlass.dispose();
      materials.darkBody.dispose();
      materials.darkEdges.dispose();
      materials.lightEdges.dispose();
      materials.glow.dispose();
    };
  }, [materials]);

  useLayoutEffect(() => {
    const accent = new THREE.Color(palette.accent);
    if (isDark) {
      materials.darkBody.emissive.copy(accent);
      materials.darkEdges.color.copy(accent);
      materials.glow.color.copy(accent);
    } else {
      materials.lightGlass.attenuationColor.copy(accent);
      materials.lightEdges.color.copy(accent);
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

  const bodyMaterial = isDark ? materials.darkBody : materials.lightGlass;
  const edgeMaterial = isDark ? materials.darkEdges : materials.lightEdges;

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
        {/* Layer 0: Interface (top) */}
        <group position={[0, getLayerY(0, openingT, opening, reducedMotion), 0]}>
          <mesh geometry={geometries.interfacePlate} material={bodyMaterial} />
          <lineSegments
            geometry={geometries.interfacePlateEdges}
            material={edgeMaterial}
          />
          {INTERFACE_PANES.map((pane, idx) => (
            <group
              key={pane.name}
              position={[pane.x, 0.08 + pane.height / 2 - 0.005, pane.z]}
            >
              <mesh
                geometry={geometries.interfacePanes[idx]}
                material={bodyMaterial}
              />
              <lineSegments
                geometry={geometries.interfacePaneEdges[idx]}
                material={edgeMaterial}
              />
            </group>
          ))}
        </group>

        {/* Layer 1: API (middle) */}
        <group position={[0, getLayerY(1, openingT, opening, reducedMotion), 0]}>
          <mesh geometry={geometries.apiPlate} material={bodyMaterial} />
          <lineSegments
            geometry={geometries.apiPlateEdges}
            material={edgeMaterial}
          />
          {API_PORT_TRANSFORMS.map((port, idx) => (
            <group
              key={idx}
              position={[port.position[0], port.position[1], port.position[2]]}
              rotation={[port.rotation[0], port.rotation[1], port.rotation[2]]}
            >
              <mesh geometry={geometries.apiPort} material={bodyMaterial} />
              <lineSegments
                geometry={geometries.apiPortEdges}
                material={edgeMaterial}
              />
            </group>
          ))}
          <mesh
            geometry={geometries.apiRing}
            material={bodyMaterial}
            position={[0, 0.185, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          />
        </group>

        {/* Layer 2: Data (bottom) */}
        <group position={[0, getLayerY(2, openingT, opening, reducedMotion), 0]}>
          {DATA_DISC_Y_OFFSETS.map((yOffset, idx) => (
            <group key={idx} position={[0, yOffset, 0]}>
              <mesh geometry={geometries.dataDisc} material={bodyMaterial} />
              <lineSegments
                geometry={geometries.dataDiscEdges}
                material={edgeMaterial}
              />
            </group>
          ))}
        </group>
      </group>
    </>
  );
}
