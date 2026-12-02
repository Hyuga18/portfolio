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
  },
  {
    name: "T201 HRIS",
    stack: "TanStack Start, React, NestJS, PostgreSQL",
    body: "Built leave workflows across the frontend and API: on-behalf filing, multi-date requests that skip weekends and holidays, and an all-or-nothing leave-credit CSV import with preview and audit logging. Added future-dated salary history, soft deletion requiring a reason, and API-level role-based visibility for sensitive fields.",
  },
  {
    name: "Tito Awards",
    stack: "Next.js, React",
    body: "Co-built the internal awards platform from scratch to replace Google Forms voting, covering the ballot, live standings, annual winners, and anonymous comments with audited unmasking. Cut a 3-second tab freeze to instant.",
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
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="experience-heading" className="type-display text-ink">
            Experience
          </h2>
          <p className="text-lg font-semibold text-muted">
            Software Developer Intern, Tito Solutions · August 2026 – present
          </p>
        </div>

        <dl className="mt-14 grid grid-cols-2 gap-x-6 gap-y-10 sm:gap-x-8 lg:mt-20 lg:grid-cols-4">
          {METRICS.map((metric) => (
            <div key={metric.label} className="flex flex-col-reverse gap-2">
              <dt className="text-base text-muted">{metric.label}</dt>
              <dd className="type-display tabular-nums text-ink">
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-16 grid gap-10 lg:mt-24 lg:grid-cols-3 lg:gap-12">
          {PRODUCTS.map((product) => (
            <article key={product.name} className="space-y-3">
              <h3 className="type-subhead text-ink">{product.name}</h3>
              <p className="text-base font-semibold text-muted">
                {product.stack}
              </p>
              <p className="max-w-prose text-base leading-[1.55] text-ink">
                {product.body}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
