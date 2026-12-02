"use client";

import {
  useEffect,
  useRef,
  type ElementType,
  type JSX,
  type ReactNode,
} from "react";

type RevealProps = {
  as?: keyof JSX.IntrinsicElements;
  delay?: 0 | 1 | 2;
  className?: string;
  children: ReactNode;
};

export function Reveal({
  as = "div",
  delay = 0,
  className,
  children,
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || el.hasAttribute("data-revealed")) {
      return;
    }

    const noObserver = typeof IntersectionObserver === "undefined";
    let alreadyVisible = noObserver;

    if (!noObserver) {
      alreadyVisible = el.getBoundingClientRect().top < window.innerHeight;
    }

    el.dataset.reveal = "";
    el.dataset.revealDelay = String(delay);

    if (alreadyVisible) {
      el.dataset.revealed = "";
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          el.dataset.revealed = "";
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, [as, delay]);

  const Tag = as as ElementType;
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
