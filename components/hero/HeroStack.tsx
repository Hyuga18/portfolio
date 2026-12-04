"use client";

import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import type { ResolvedTheme } from "@/lib/theme";
import { shouldUseStill } from "@/components/stack/capability";
import { OPENING } from "@/components/stack/motion";

const STACK_ARIA_LABEL =
  "The Stack: three layers, interface on top, API in the middle, data at the base.";

const HeroStackCanvas = dynamic(() => import("./HeroStackCanvas"), {
  ssr: false,
});

export type HeroStackProps = {
  openingT?: number;
  opening?: number;
  openingActive?: boolean;
  onReady?: () => void;
  onUseStill?: () => void;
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

export function HeroStack({
  openingT = OPENING.desktop,
  opening = OPENING.desktop,
  openingActive = false,
  onReady,
  onUseStill,
}: HeroStackProps) {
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
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const onUseStillRef = useRef(onUseStill);

  useLayoutEffect(() => {
    onUseStillRef.current = onUseStill;
  }, [onUseStill]);

  useEffect(() => {
    if (reducedMotion || forcedStill) {
      if (reducedMotion) {
        onUseStillRef.current?.();
      }
      return;
    }

    const deviceMemory = (navigator as Navigator & { deviceMemory?: number })
      .deviceMemory;
    if (deviceMemory !== undefined && deviceMemory <= 2) {
      onUseStillRef.current?.();
      return;
    }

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
      onUseStillRef.current?.();
      return;
    }

    if (typeof requestAnimationFrame !== "function") {
      onUseStillRef.current?.();
      return;
    }

    const rafId = requestAnimationFrame(() => setMountCanvas(true));

    return () => {
      cancelAnimationFrame(rafId);
      setMountCanvas(false);
      setCanvasReady(false);
    };
  }, [reducedMotion, forcedStill]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setInView(entry.isIntersecting);
        }
      },
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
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
    onUseStill?.();
  }, [onUseStill]);

  const handleReady = useCallback(() => {
    setCanvasReady(true);
    onReady?.();
  }, [onReady]);

  const showCanvas = !reducedMotion && !forcedStill && mountCanvas;
  const showStill = !showCanvas || !canvasReady;
  const hideStill = openingActive && !reducedMotion && !forcedStill;
  const active = showCanvas && inView && tabVisible;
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
          sizes="(min-width: 1600px) 544px, (min-width: 1024px) 34vw, 58vw"
          data-opening-still=""
          className={
            hideStill
              ? "h-full w-full object-contain opacity-0"
              : "h-full w-full object-contain"
          }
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
            <HeroStackCanvas
              ariaLabel={STACK_ARIA_LABEL}
              theme={theme}
              openingT={openingT}
              opening={opening}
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
