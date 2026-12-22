"use client";

import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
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
} from "./modelParts";
import {
  createStackMaterials,
  loadStackTextures,
  type StackMaterials,
} from "./materials";
import {
  SPIN_RAD_PER_S,
  damp,
  layerOffset,
  type StackLayerIndex,
} from "./motion";

export type StackSceneProps = {
  theme: ResolvedTheme;
  /** Layers rest together until the section is in view, then separate. */
  open: boolean;
  activeLayer: StackLayerIndex | null;
  onLayerHover?: (layer: StackLayerIndex | null) => void;
  pointer: { x: number; y: number };
  reducedMotion: boolean;
  onReady?: () => void;
  onError?: () => void;
};

const LAYERS = [
  { index: 0, key: "interface" },
  { index: 1, key: "api" },
  { index: 2, key: "data" },
] as const;

const BASE_ROTATION_X = 0.42;
const BASE_ROTATION_Y = -0.52;
const POINTER_DAMP_LAMBDA = 4;
const LAYER_DAMP_LAMBDA = 5;
const MAX_TILT_Y = 0.3;
const MAX_TILT_X = 0.1;

function clampPointer(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-1, Math.min(1, value));
}

// A photo studio in miniature: strip lights overhead so flat metal shows bands, one on each side for the edges.
const StackEnvironment = memo(function StackEnvironment({
  theme,
}: {
  theme: ResolvedTheme;
}) {
  const isDark = theme === "dark";
  return (
    <Environment key={theme} resolution={256} frames={1}>
      <color attach="background" args={[isDark ? "#1b1d1f" : "#8f8c87"]} />
      {/* The layers spin around their own axis, so flat metal always mirrors the area near
          z = -4. The slanted strip there is what draws the bright band across the platter. */}
      {[
        { z: -4.1, depth: 0.4, power: 1.1 },
        { z: -6.4, depth: 1.2, power: 0.6 },
        { z: -1.4, depth: 1.8, power: 0.8 },
      ].map(({ z, depth, power }) => (
        <Lightformer
          key={z}
          form="rect"
          intensity={(isDark ? 2.6 : 3.6) * power}
          color="#fffaf2"
          position={[0, 6, z]}
          rotation={[Math.PI / 2, 0, 0.5]}
          scale={[12, depth, 1]}
        />
      ))}
      <Lightformer
        form="rect"
        intensity={isDark ? 0.45 : 0.6}
        color="#eef2f3"
        position={[0, 0, 7]}
        rotation={[0, Math.PI, 0]}
        scale={[8, 3, 1]}
      />
      <Lightformer
        form="rect"
        intensity={isDark ? 2.4 : 2.6}
        color="#ffffff"
        position={[6, 2, 2]}
        rotation={[0, -Math.PI / 2, 0]}
        scale={[6, 1.2, 1]}
      />
      <Lightformer
        form="rect"
        intensity={isDark ? 1.4 : 1.6}
        color="#dfeaf0"
        position={[-6, 1.5, 3]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[7, 1.6, 1]}
      />
    </Environment>
  );
});

const StackLayerParts = memo(function StackLayerParts({
  parts,
  materials,
}: {
  parts: readonly StackModelPart[];
  materials: StackMaterials;
}) {
  return parts.map((part) => (
    <mesh
      key={part.name}
      geometry={part.geometry}
      material={materials[part.role]}
      position={part.position}
      quaternion={part.quaternion}
      scale={part.scale}
      castShadow
      receiveShadow={part.role !== "screen"}
    />
  ));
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
  open,
  activeLayer,
  onLayerHover,
  pointer,
  reducedMotion,
  onReady,
  onError,
}: StackSceneProps) {
  const isDark = theme === "dark";

  const [models, setModels] = useState<StackLayerModels | null>(null);
  const [materials, setMaterials] = useState<StackMaterials | null>(null);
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
      loadStackTextures(),
    ])
      .then(([interfaceParts, apiParts, dataParts, textures]) => {
        if (!cancelled) {
          setMaterials(createStackMaterials(textures));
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

  useEffect(() => {
    if (!materials) return;
    return () => {
      for (const material of Object.values(materials)) {
        material.dispose();
      }
    };
  }, [materials]);

  const rootRef = useRef<THREE.Group>(null);
  const layerRefs = useRef<Array<THREE.Group | null>>([null, null, null]);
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

    if (open) {
      spinRef.current += SPIN_RAD_PER_S * dt;
    }

    for (const { index } of LAYERS) {
      const layer = layerRefs.current[index];
      if (layer) {
        const target = LAYER_REST_Y[index] + layerOffset(index, open, activeLayer);
        layer.position.y = damp(layer.position.y, target, LAYER_DAMP_LAMBDA, dt);
      }
    }

    const targetTiltY = clampPointer(pointer.x) * MAX_TILT_Y;
    const targetTiltX = clampPointer(pointer.y) * MAX_TILT_X;

    tiltXRef.current = damp(tiltXRef.current, targetTiltX, POINTER_DAMP_LAMBDA, dt);
    tiltYRef.current = damp(tiltYRef.current, targetTiltY, POINTER_DAMP_LAMBDA, dt);

    root.rotation.x = BASE_ROTATION_X + tiltXRef.current;
    root.rotation.y = BASE_ROTATION_Y + spinRef.current + tiltYRef.current;
  });

  return (
    <>
      <StackEnvironment theme={theme} />

      <directionalLight
        position={[3.2, 7, 4]}
        intensity={isDark ? 1.5 : 2.2}
        color="#fff7ec"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-2.6}
        shadow-camera-right={2.6}
        shadow-camera-top={2.8}
        shadow-camera-bottom={-2.8}
        shadow-camera-near={2}
        shadow-camera-far={14}
        shadow-bias={-0.0006}
        shadow-normalBias={0.012}
        shadow-radius={3}
      />

      <group ref={rootRef}>
        {models && materials && (
          <>
            {LAYERS.map(({ index, key }) => (
              <group
                key={key}
                ref={(node) => {
                  layerRefs.current[index] = node;
                }}
                position-y={LAYER_REST_Y[index]}
                onPointerOver={(event) => {
                  event.stopPropagation();
                  onLayerHover?.(index);
                }}
                onPointerOut={() => onLayerHover?.(null)}
              >
                <StackLayerParts
                  parts={models[key]}
                  materials={materials}
                />
              </group>
            ))}
            <ModelReadySignal onReady={onReady} />
          </>
        )}
      </group>
    </>
  );
}
