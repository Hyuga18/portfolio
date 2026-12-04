"use client";

import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import { HeroStack } from "@/components/hero/HeroStack";
import { HERO_Z, STACK_PLACEMENT } from "@/components/hero/placement";
import { useOpening } from "@/components/hero/useOpening";
import { photoProgress, typeProgress } from "@/components/stack/motion";
import { PERSON } from "@/lib/site";

type HeroProps = {
  stack?: ReactNode;
};

const STACK_STYLE = {
  "--stack-desktop-left": STACK_PLACEMENT.desktop.left,
  "--stack-desktop-top": STACK_PLACEMENT.desktop.top,
  "--stack-desktop-width": STACK_PLACEMENT.desktop.width,
  "--stack-desktop-aspect": STACK_PLACEMENT.desktop.aspectRatio,
  "--stack-mobile-left": STACK_PLACEMENT.mobile.left,
  "--stack-mobile-top": STACK_PLACEMENT.mobile.top,
  "--stack-mobile-width": STACK_PLACEMENT.mobile.width,
  "--stack-mobile-aspect": STACK_PLACEMENT.mobile.aspectRatio,
} as CSSProperties;

export function Hero({ stack }: HeroProps) {
  const { playing, t, total, start, skip } = useOpening({
    waitForReady: stack === undefined,
  });
  const tp = playing ? typeProgress(t, total) : 1;
  const pp = playing ? photoProgress(t, total) : 1;

  const headingStyle: CSSProperties | undefined = playing
    ? { opacity: tp }
    : undefined;
  const firstWordStyle: CSSProperties | undefined = playing
    ? { transform: `translate3d(${(1 - tp) * -32}px, 0, 0)` }
    : undefined;
  const lastWordStyle: CSSProperties | undefined = playing
    ? { transform: `translate3d(${(1 - tp) * 32}px, 0, 0)` }
    : undefined;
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
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-clip lg:h-[calc(100svh-5.25rem)] lg:min-h-[34rem] lg:max-h-[56rem]"
    >
      <div className="page-wrap h-full">
        <div className="relative flex flex-col pb-16 pt-2 lg:h-full lg:pb-0 lg:pt-4">
          <div className="hero-stage relative flex flex-col lg:h-full">
            <h1
              id="hero-heading"
              data-opening-heading=""
              className="type-poster text-ink"
              style={headingStyle}
            >
              <span
                className={`relative ${HERO_Z.type} block`}
                style={firstWordStyle}
              >
                Meinard
              </span>{" "}
              <span
                className={`absolute right-0 bottom-0 ${HERO_Z.type} block lg:bottom-12`}
                style={lastWordStyle}
              >
                Ga
              </span>
            </h1>

            <div className="hero-media-stage relative mt-1 flex items-end justify-center sm:mt-2 lg:static lg:mt-0 lg:block">
              <div
                aria-hidden={stackContent ? undefined : true}
                className={`hero-stack-box pointer-events-none absolute ${HERO_Z.stack}`}
                style={STACK_STYLE}
              >
                {stackContent}
              </div>

              <div
                className={`relative ${HERO_Z.photo} aspect-[662/1111] h-full max-w-full lg:pointer-events-none lg:absolute lg:bottom-0 lg:left-[57%] lg:h-[92%] lg:-translate-x-1/2`}
              >
                <div
                  data-opening-photo=""
                  className="relative h-full w-full"
                  style={photoStyle}
                >
                  <Image
                    src="/me.png"
                    alt="Meinard Ga in a dark suit, looking to the side"
                    width={662}
                    height={1111}
                    preload
                    sizes="(min-width: 1024px) 520px, 75vw"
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

          <div
            className={`relative ${HERO_Z.foreground} mt-4 max-w-md sm:mt-6 lg:absolute lg:bottom-12 lg:left-0 lg:mt-0 lg:max-w-[21rem] xl:max-w-[27rem]`}
          >
            <p className="text-lg font-semibold leading-[1.5] text-ink">
              {PERSON.role} · {PERSON.availability}
            </p>
            <p className="mt-2 text-base leading-[1.55] text-muted">
              React and Next.js in front, NestJS and Postgres behind.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-6 sm:mt-6">
              <a href="#work" className="btn-primary">
                See selected work
              </a>
              <a href={PERSON.cvPath} download className="link-action">
                Download CV
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
