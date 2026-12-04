"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Canvas } from "@react-three/fiber";
import type { ResolvedTheme } from "@/lib/theme";
import { StackScene } from "@/components/stack/StackScene";
import { OPENING } from "@/components/stack/motion";

const STATIC_POINTER = { x: 0, y: 0 };

export function StackStillClient() {
  const searchParams = useSearchParams();
  const theme: ResolvedTheme =
    searchParams.get("theme") === "dark" ? "dark" : "light";
  const [ready, setReady] = useState(false);

  const handleReady = useCallback(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevTheme = html.dataset.theme;
    const prevHtmlBg = html.style.backgroundColor;
    const prevBodyBg = body.style.backgroundColor;

    html.dataset.theme = theme;
    html.style.backgroundColor = "transparent";
    body.style.backgroundColor = "transparent";

    return () => {
      if (prevTheme === undefined) {
        delete html.dataset.theme;
      } else {
        html.dataset.theme = prevTheme;
      }
      html.style.backgroundColor = prevHtmlBg;
      body.style.backgroundColor = prevBodyBg;
    };
  }, [theme]);

  return (
    <div
      data-stack-still-ready={ready ? "true" : "false"}
      className="fixed inset-0 h-screen w-screen bg-transparent"
    >
      <Canvas
        camera={{ position: [0, 0.15, 6.8], fov: 36 }}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        dpr={[1, 2]}
      >
        <StackScene
          theme={theme}
          openingT={OPENING.desktop}
          opening={OPENING.desktop}
          pointer={STATIC_POINTER}
          reducedMotion={true}
          onReady={handleReady}
        />
      </Canvas>
    </div>
  );
}
