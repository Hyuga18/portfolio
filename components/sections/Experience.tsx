import Image from "next/image";
import { Reveal } from "@/components/Reveal";

const TICKETO_FACTS = [
  { value: "4s → 0", label: "backlog freeze removed" },
  { value: "~50×", label: "fewer database calls on CSV import" },
] as const;

const PRODUCTS = [
  {
    name: "Ticketo",
    stack: "TanStack Start, Drizzle ORM, PostgreSQL",
    body: "Removed a 4-second freeze on backlogs with 1,000+ tickets by replacing pagination with batched infinite scroll, and moved filtering into the browser. Built the Jira CSV import end to end with pre-write validation, duplicate detection, and bulk inserts that cut database calls by about 50×, plus release plans, dependency arrows with undo, and multi-card drag-and-drop.",
    screenshot: {
      src: "/experience/ticketo.jpg",
      alt: "Ticketo delivery tracker landing page showing a sample sprint delivery board",
      width: 1440,
      height: 900,
    },
  },
  {
    name: "T201 HRIS",
    stack: "TanStack Start, React, NestJS, PostgreSQL",
    body: "Built leave workflows across the frontend and API: on-behalf filing, multi-date requests that skip weekends and holidays, and an all-or-nothing leave-credit CSV import with preview and audit logging. Added future-dated salary history, soft deletion requiring a reason, and API-level role-based visibility for sensitive fields.",
    screenshot: {
      src: "/experience/t201.jpg",
      alt: "T201 HRIS employee records platform landing page with a sample dashboard preview",
      width: 1440,
      height: 900,
    },
  },
  {
    name: "Tito Awards",
    stack: "Next.js, React",
    body: "Co-built the internal awards platform from scratch to replace Google Forms voting, covering the ballot, live standings, annual winners, and anonymous comments with audited unmasking. Cut a 3-second tab freeze to instant.",
    screenshot: {
      src: "/experience/tito-awards.jpg",
      alt: "Tito Awards peer-recognition platform landing page",
      width: 1264,
      height: 790,
    },
  },
] as const;

type Product = (typeof PRODUCTS)[number];

function Screenshot({ product, sizes }: { product: Product; sizes: string }) {
  return (
    <div className="aspect-[16/10] overflow-hidden bg-surface outline-1 -outline-offset-1 outline-ink/15">
      <div data-reveal-scale="" className="h-full w-full">
        <Image
          src={product.screenshot.src}
          alt={product.screenshot.alt}
          width={product.screenshot.width}
          height={product.screenshot.height}
          sizes={sizes}
          className="h-full w-full object-cover object-top [[data-theme=dark]_&]:brightness-[0.94]"
        />
      </div>
    </div>
  );
}

export function Experience() {
  const [ticketo, ...others] = PRODUCTS;

  return (
    <section
      id="experience"
      aria-labelledby="experience-heading"
      className="pt-20 sm:pt-28 lg:pt-36"
    >
      <div className="page-wrap">
        <Reveal delay={0} className="space-y-3">
          <h2 id="experience-heading" className="type-display text-ink">
            Experience
          </h2>
          <p className="text-lg font-semibold text-muted">
            Software Developer Intern, Tito Solutions · August 2026 – present
          </p>
        </Reveal>

        <Reveal delay={1} className="mt-10 lg:mt-14">
          <p className="type-subhead max-w-[46rem] font-semibold text-ink">
            <b className="font-extrabold text-accent">
              290+ merged pull requests
            </b>{" "}
            across three internal products used by{" "}
            <b className="font-extrabold text-accent">100+ employees</b>, from
            the database up to the last interaction.
          </p>
        </Reveal>

        <article
          aria-labelledby="experience-ticketo"
          className="mt-12 grid gap-8 lg:mt-16 lg:grid-cols-12 lg:items-start lg:gap-12"
        >
          <Reveal delay={2} className="lg:col-span-8">
            <Screenshot
              product={ticketo}
              sizes="(min-width: 1440px) 880px, (min-width: 1024px) 64vw, 100vw"
            />
          </Reveal>

          <Reveal delay={1} className="space-y-4 lg:col-span-4">
            <h3 id="experience-ticketo" className="type-display text-ink">
              {ticketo.name}
            </h3>
            <p className="text-base font-semibold text-muted">{ticketo.stack}</p>
            <p className="max-w-prose text-base leading-[1.55] text-ink">
              {ticketo.body}
            </p>
            <dl className="border-t border-ink/15">
              {TICKETO_FACTS.map((fact) => (
                <div
                  key={fact.label}
                  className="grid grid-cols-[6.5rem_1fr] items-baseline gap-4 border-b border-ink/15 py-3"
                >
                  <dt className="type-subhead whitespace-nowrap tabular-nums text-ink">
                    {fact.value}
                  </dt>
                  <dd className="text-base leading-[1.4] text-muted">
                    {fact.label}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </article>

        <div className="mt-14 grid gap-12 md:grid-cols-2 lg:mt-20 lg:gap-12">
          {others.map((product, index) => (
            <Reveal key={product.name} delay={index === 0 ? 0 : 1}>
              <article className="space-y-5">
                <Screenshot
                  product={product}
                  sizes="(min-width: 1440px) 640px, (min-width: 768px) 46vw, 100vw"
                />
                <div className="space-y-2.5">
                  <h3 className="type-subhead text-ink">{product.name}</h3>
                  <p className="text-base font-semibold text-muted">
                    {product.stack}
                  </p>
                  <p className="max-w-prose text-base leading-[1.55] text-ink">
                    {product.body}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
