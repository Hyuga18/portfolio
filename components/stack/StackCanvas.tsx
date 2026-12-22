"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { ResolvedTheme } from "@/lib/theme";
import { createFpsProbe, type FpsProbe } from "@/components/stack/capability";
import type { StackLayerIndex } from "@/components/stack/motion";
import { StackScene } from "@/components/stack/StackScene";

export type StackCanvasProps = {
  ariaLabel: string;
  theme: ResolvedTheme;
  open: boolean;
  activeLayer: StackLayerIndex | null;
  onLayerHover?: (layer: StackLayerIndex | null) => void;
  reducedMotion: boolean;
  active: boolean;
  onSlowFps: () => void;
  onReady?: () => void;
};

function FpsMonitor({
  active,
  reducedMotion,
  onSlow,
}: {
  active: boolean;
  reducedMotion: boolean;
  onSlow: () => void;
}) {
  const probeRef = useRef<FpsProbe | null>(null);
  const warmupFramesRef = useRef(0);
  const settledRef = useRef(false);

  useEffect(() => {
    // Reset an unfinished probe across tab-hidden or off-screen pauses so resume time does not look like low FPS.
    if (!active && !settledRef.current) {
      probeRef.current = null;
      warmupFramesRef.current = 0;
    }
  }, [active]);

  useFrame(() => {
    if (!active || reducedMotion || settledRef.current) {
      return;
    }
    if (warmupFramesRef.current < 2) {
      warmupFramesRef.current += 1;
      return;
    }
    if (!probeRef.current) {
      probeRef.current = createFpsProbe(2000, 30);
    }
    probeRef.current.tick(performance.now());
    const verdict = probeRef.current.verdict();
    if (verdict !== "pending") {
      settledRef.current = true;
      if (verdict === "slow") {
        onSlow();
      }
    }
  });

  return null;
}

export default function StackCanvas({
  ariaLabel,
  theme,
  open,
  activeLayer,
  onLayerHover,
  reducedMotion,
  active,
  onSlowFps,
  onReady,
}: StackCanvasProps) {
  const pointer = useMemo(() => ({ x: 0, y: 0 }), []);
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);
  const [modelsReady, setModelsReady] = useState(false);

  const handleSceneReady = useCallback(() => {
    setModelsReady(true);
    onReady?.();
  }, [onReady]);

  useEffect(() => {
    if (!active || reducedMotion) {
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (window.innerWidth <= 0 || window.innerHeight <= 0) {
        return;
      }
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, [active, reducedMotion, pointer]);

  useEffect(() => {
    if (!canvasEl) {
      return;
    }
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      onSlowFps();
    };
    canvasEl.addEventListener("webglcontextlost", handleContextLost);
    return () => {
      canvasEl.removeEventListener("webglcontextlost", handleContextLost);
    };
  }, [canvasEl, onSlowFps]);

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0.15, 6.8], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: "default" }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", ariaLabel);
        setCanvasEl(canvas);
      }}
    >
      <FpsMonitor
        active={active && modelsReady}
        reducedMotion={reducedMotion}
        onSlow={onSlowFps}
      />
      <StackScene
        theme={theme}
        open={open}
        activeLayer={activeLayer}
        onLayerHover={onLayerHover}
        pointer={pointer}
        reducedMotion={reducedMotion}
        onReady={handleSceneReady}
        onError={onSlowFps}
      />
    </Canvas>
  );
}
