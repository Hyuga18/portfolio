"use client";

import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import { HeroStack } from "@/components/hero/HeroStack";
import { HERO_Z, STACK_PLACEMENT } from "@/components/hero/placement";
import { useOpening } from "@/components/hero/useOpening";
import { photoProgress } from "@/components/stack/motion";
import { PERSON } from "@/lib/site";

type HeroProps = {
  stack?: ReactNode;
};

const STACK_STYLE = {
  "--stack-desktop-top": STACK_PLACEMENT.desktop.top,
  "--stack-desktop-width": STACK_PLACEMENT.desktop.width,
  "--stack-mobile-top": STACK_PLACEMENT.mobile.top,
  "--stack-mobile-width": STACK_PLACEMENT.mobile.width,
  "--stack-aspect": STACK_PLACEMENT.aspectRatio,
  "--stack-lift": STACK_PLACEMENT.lift,
} as CSSProperties;

export function Hero({ stack }: HeroProps) {
  const { playing, t, total, start, skip } = useOpening({
    waitForReady: stack === undefined,
  });
  const pp = playing ? photoProgress(t, total) : 1;

  const photoStyle: CSSProperties | undefined = playing
    ? { opacity: pp, transform: `translate3d(0, ${(1 - pp) * 28}px, 0)` }
    : undefined;

  const stackContent =
    stack !== undefined ? (
      stack
    ) : (
      <HeroStack
        openingT={t}
        opening={total}
        openingActive={playing}
        onReady={start}
        onUseStill={skip}
      />
    );

  return (
    <section aria-labelledby="hero-heading" className="relative isolate overflow-clip">
      <div className="page-wrap">
        <div className="hero-plate relative">
          <div className="hero-lede">
            <h1
              id="hero-heading"
              className={`type-poster relative ${HERO_Z.type} text-ink`}
            >
              <span className="block">Meinard</span>{" "}
              <span className="hero-ga">Ga</span>
            </h1>

            <div className={`hero-copy relative ${HERO_Z.foreground}`}>
              <p className="type-subhead text-ink">
                {PERSON.role}{" "}
                <span className="block text-accent">{PERSON.availability}</span>
              </p>
              <p className="mt-4 text-lg leading-[1.5] text-muted">
                React and Next.js in front, NestJS and Postgres behind.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="#work" className="btn-primary">
                  See selected work
                </a>
                <a href={PERSON.cvPath} download className="btn-line">
                  Download CV
                </a>
              </div>
            </div>
          </div>

          <p
            className={`hero-credits relative ${HERO_Z.foreground} flex flex-col gap-x-8 gap-y-1 border-t border-ink/15 pt-3.5 text-base text-muted lg:flex-row lg:flex-wrap lg:pb-5`}
          >
            <span>
              Based in{" "}
              <strong className="font-semibold text-ink">
                Cavite, Philippines (GMT+8)
              </strong>
            </span>
            <span>
              Software Developer Intern,{" "}
              <strong className="font-semibold text-ink">Tito Solutions</strong>
            </span>
            <span>
              BSIT, graduating{" "}
              <strong className="font-semibold text-ink">March 2027</strong>
            </span>
          </p>

          <div className="hero-figure pointer-events-none absolute">
            <div
              aria-hidden={stackContent ? undefined : true}
              className={`hero-stack-box absolute ${HERO_Z.stack}`}
              style={STACK_STYLE}
            >
              {stackContent}
            </div>

            <div
              data-opening-photo=""
              className={`relative ${HERO_Z.photo} h-full w-full`}
              style={photoStyle}
            >
              <Image
                src="/me.png"
                alt="Meinard Ga in a dark suit, looking to the side"
                width={662}
                height={1111}
                preload
                sizes="(min-width: 1024px) 27rem, 60vw"
                className="h-full w-full object-contain object-bottom"
              />
              <span
                aria-hidden="true"
                className="hero-rim-light pointer-events-none absolute inset-0"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
