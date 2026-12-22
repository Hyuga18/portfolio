import Image from "next/image";
import { PERSON } from "@/lib/site";

export function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="relative overflow-clip">
      <div className="page-wrap">
        <div className="hero-plate relative">
          <div className="hero-lede">
            <h1 id="hero-heading" className="type-poster relative z-10 text-ink">
              <span className="block">Meinard</span>{" "}
              <span className="hero-ga">Ga</span>
            </h1>

            <div className="hero-copy relative z-10">
              <p className="type-subhead text-ink">
                {PERSON.role}{" "}
                <span className="block text-accent">{PERSON.availability}</span>
              </p>
              <p className="mt-4 text-lg leading-[1.5] text-muted">
                <strong className="font-semibold text-ink">
                  290+ merged pull requests
                </strong>{" "}
                across three internal products used by{" "}
                <strong className="font-semibold text-ink">
                  100+ employees
                </strong>
                . React and Next.js in front, NestJS and Postgres behind.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a href="#work" className="btn-primary">
                  See selected work
                </a>
                <a href={PERSON.cvPath} download className="btn-line">
                  Download CV
                </a>
              </div>
            </div>
          </div>

          <p className="hero-credits relative z-10 flex flex-col gap-x-8 gap-y-1 border-t border-ink/15 pt-3.5 text-base text-muted lg:flex-row lg:flex-wrap lg:pb-5">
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
            <Image
              src="/me.png"
              alt="Meinard Ga in a dark suit, looking to the side"
              width={666}
              height={1117}
              preload
              sizes="(min-width: 1024px) 23rem, 60vw"
              className="h-full w-full object-contain object-bottom"
            />
            <span aria-hidden="true" className="hero-rim-light absolute inset-0" />
          </div>
        </div>
      </div>
    </section>
  );
}
