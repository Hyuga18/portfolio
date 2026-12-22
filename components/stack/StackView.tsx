"use client";

import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import type { ResolvedTheme } from "@/lib/theme";
import { shouldUseStill } from "@/components/stack/capability";
import type { StackLayerIndex } from "@/components/stack/motion";

const STACK_ARIA_LABEL =
  "The Stack: three layers, interface on top, API in the middle, data at the base.";

const StackCanvas = dynamic(() => import("./StackCanvas"), {
  ssr: false,
});

export type StackViewProps = {
  activeLayer?: StackLayerIndex | null;
  onLayerHover?: (layer: StackLayerIndex | null) => void;
};

type ErrorBoundaryProps = {
  onError: () => void;
  children: ReactNode;
};

type ErrorBoundaryState = {
  hasError: boolean;
};

class StackErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

function getDocumentTheme(): ResolvedTheme {
  if (typeof document === "undefined") {
    return "light";
  }
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function getServerTheme(): ResolvedTheme {
  return "light";
}

function subscribeDocumentTheme(listener: () => void): () => void {
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") {
    return () => {};
  }
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}

function detectWebGL(): boolean {
  if (typeof document === "undefined") {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) {
      return false;
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

function getServerReducedMotion(): boolean {
  return false;
}

function subscribeReducedMotion(listener: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  try {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (typeof media.addEventListener !== "function") {
      return () => {};
    }
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  } catch {
    return () => {};
  }
}

let cachedWebGLSupport: boolean | null = null;

export function StackView({
  activeLayer = null,
  onLayerHover,
}: StackViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const theme = useSyncExternalStore(
    subscribeDocumentTheme,
    getDocumentTheme,
    getServerTheme,
  );
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotion,
  );

  const [forcedStill, setForcedStill] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [mountCanvas, setMountCanvas] = useState(false);
  // `near` starts the 3D download shortly before the section arrives, `visible` runs the
  // render loop, and `inView` separates the layers once enough of the model is on screen.
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    if (!near || reducedMotion || forcedStill) {
      return;
    }

    const deviceMemory = (navigator as Navigator & { deviceMemory?: number })
      .deviceMemory;
    if (cachedWebGLSupport === null) {
      cachedWebGLSupport = detectWebGL();
    }

    if (
      shouldUseStill({
        reducedMotion: false,
        webgl: cachedWebGLSupport,
        deviceMemory,
      })
    ) {
      return;
    }

    const rafId = requestAnimationFrame(() => setMountCanvas(true));

    return () => {
      cancelAnimationFrame(rafId);
      setMountCanvas(false);
      setCanvasReady(false);
    };
  }, [near, reducedMotion, forcedStill]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }
    const nearObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          nearObserver.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    const viewObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (entry) {
          setVisible(entry.isIntersecting);
          setInView(entry.intersectionRatio >= 0.25);
        }
      },
      { threshold: [0, 0.25] },
    );
    nearObserver.observe(el);
    viewObserver.observe(el);
    return () => {
      nearObserver.disconnect();
      viewObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }
    const handleVisibility = () => {
      setTabVisible(!document.hidden);
    };
    handleVisibility();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const handleFallback = useCallback(() => {
    setForcedStill(true);
    setMountCanvas(false);
    setCanvasReady(false);
    // The canvas is going away, so it can no longer report the pointer leaving a layer.
    onLayerHover?.(null);
  }, [onLayerHover]);

  const handleReady = useCallback(() => setCanvasReady(true), []);

  const showCanvas = !reducedMotion && !forcedStill && mountCanvas;
  const showStill = !showCanvas || !canvasReady;
  // Keep rendering until the first models are on screen, so a quick scroll past never leaves it blank.
  const active = showCanvas && (visible || !canvasReady) && tabVisible;
  const stillSrc =
    theme === "dark" ? "/stack-still-dark.png" : "/stack-still-light.png";

  return (
    <div ref={containerRef} className="relative h-full w-full">
      {showStill && (
        <Image
          src={stillSrc}
          alt={STACK_ARIA_LABEL}
          width={1200}
          height={900}
          sizes="(min-width: 1024px) 54rem, 145vw"
          className="h-full w-full object-cover"
        />
      )}

      {showCanvas && (
        <div
          aria-hidden={!canvasReady || undefined}
          className={
            canvasReady
              ? "absolute inset-0 h-full w-full"
              : "pointer-events-none absolute inset-0 h-full w-full opacity-0"
          }
        >
          <StackErrorBoundary onError={handleFallback}>
            <StackCanvas
              ariaLabel={STACK_ARIA_LABEL}
              theme={theme}
              open={inView}
              activeLayer={activeLayer}
              onLayerHover={onLayerHover}
              reducedMotion={reducedMotion}
              active={active}
              onSlowFps={handleFallback}
              onReady={handleReady}
            />
          </StackErrorBoundary>
        </div>
      )}
    </div>
  );
}
