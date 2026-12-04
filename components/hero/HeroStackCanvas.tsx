"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { ResolvedTheme } from "@/lib/theme";
import { createFpsProbe, type FpsProbe } from "@/components/stack/capability";
import { StackScene } from "@/components/stack/StackScene";

export type HeroStackCanvasProps = {
  ariaLabel: string;
  theme: ResolvedTheme;
  openingT: number;
  opening: number;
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

export default function HeroStackCanvas({
  ariaLabel,
  theme,
  openingT,
  opening,
  reducedMotion,
  active,
  onSlowFps,
  onReady,
}: HeroStackCanvasProps) {
  const pointer = useMemo(() => ({ x: 0, y: 0 }), []);
  const createdCleanupRef = useRef<(() => void) | null>(null);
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
    return () => {
      createdCleanupRef.current?.();
      createdCleanupRef.current = null;
    };
  }, []);

  return (
    <Canvas
      dpr={[1, 2]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0.15, 6.8], fov: 36 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        createdCleanupRef.current?.();

        // Frosted glass (roughness 0.28) blurs the transmission pass anyway, so 1/4 res cuts GPU/CPU fill cost 16x.
        gl.transmissionResolutionScale = 0.25;

        const canvas = gl.domElement;
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", ariaLabel);

        const handleContextLost = (event: Event) => {
          event.preventDefault();
          onSlowFps();
        };
        canvas.addEventListener("webglcontextlost", handleContextLost);

        createdCleanupRef.current = () => {
          canvas.removeEventListener("webglcontextlost", handleContextLost);
        };
      }}
    >
      <FpsMonitor
        active={active && modelsReady}
        reducedMotion={reducedMotion}
        onSlow={onSlowFps}
      />
      <StackScene
        theme={theme}
        openingT={openingT}
        opening={opening}
        pointer={pointer}
        reducedMotion={reducedMotion}
        onReady={handleSceneReady}
        onError={onSlowFps}
      />
    </Canvas>
  );
}
