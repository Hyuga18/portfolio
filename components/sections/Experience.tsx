import Image from "next/image";
import { Reveal } from "@/components/Reveal";

const METRICS = [
  { value: "290+", label: "merged pull requests" },
  { value: "100+", label: "employees using the products" },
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

export function Experience() {
  return (
    <section
      id="experience"
      aria-labelledby="experience-heading"
      className="py-20 sm:py-28"
    >
      <div className="page-wrap">
        <Reveal
          delay={0}
          className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
        >
          <h2 id="experience-heading" className="type-display text-ink">
            Experience
          </h2>
          <p className="text-lg font-semibold text-muted">
            Software Developer Intern, Tito Solutions · August 2026 – present
          </p>
        </Reveal>

        <Reveal delay={1} className="mt-14 lg:mt-20">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-10 sm:gap-x-8 lg:grid-cols-4">
            {METRICS.map((metric) => (
              <div key={metric.label} className="flex flex-col-reverse gap-2">
                <dt className="text-base text-muted">{metric.label}</dt>
                <dd className="type-display tabular-nums text-ink">
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>

        <div className="mt-16 space-y-16 lg:mt-24 lg:space-y-24">
          {PRODUCTS.map((product) => (
            <article
              key={product.name}
              className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12"
            >
              <Reveal delay={1} className="space-y-3 lg:col-span-5">
                <h3 className="type-subhead text-ink">{product.name}</h3>
                <p className="text-base font-semibold text-muted">
                  {product.stack}
                </p>
                <p className="max-w-prose text-base leading-[1.55] text-ink">
                  {product.body}
                </p>
              </Reveal>

              <Reveal delay={2} className="lg:col-span-7">
                <div className="surface-band aspect-[16/10] overflow-hidden">
                  <div data-reveal-scale="" className="h-full w-full">
                    <Image
                      src={product.screenshot.src}
                      alt={product.screenshot.alt}
                      width={product.screenshot.width}
                      height={product.screenshot.height}
                      sizes="(min-width: 1440px) 760px, (min-width: 1024px) 58vw, 100vw"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                </div>
              </Reveal>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
