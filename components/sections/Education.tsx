import { Reveal } from "@/components/Reveal";

export function Education() {
  return (
    <section
      id="education"
      aria-labelledby="education-heading"
      className="py-16 sm:py-20"
    >
      <div className="page-wrap grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
        <Reveal delay={0} className="lg:col-span-4">
          <h2 id="education-heading" className="type-display text-ink">
            Education
          </h2>
        </Reveal>

        <Reveal delay={1} className="space-y-2 lg:col-span-4">
          <h3 className="type-subhead text-ink">
            BS in Information Technology
          </h3>
          <p className="text-base text-ink">
            Adventist University of the Philippines (AUP), Silang, Cavite
          </p>
          <p className="text-base text-muted">
            Graduating March 2027 · GPA 3.50/4.00
          </p>
        </Reveal>

        <Reveal delay={2} className="space-y-4 lg:col-span-4">
          <h3 className="type-subhead text-ink">Leadership</h3>
          <div>
            <p className="text-base font-semibold text-ink">
              Head Technical Director, Central Student Council
            </p>
            <p className="text-base text-muted">2025–2026</p>
          </div>
          <div>
            <p className="text-base font-semibold text-ink">
              Technical Director, Silang Memoir yearbook
            </p>
            <p className="text-base text-muted">2025–2026</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
