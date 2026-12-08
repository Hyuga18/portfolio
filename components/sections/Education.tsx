import { Reveal } from "@/components/Reveal";

export function Education() {
  return (
    <section
      id="education"
      aria-labelledby="education-heading"
      className="pt-20 sm:pt-28 lg:pt-36"
    >
      <div className="page-wrap">
        <Reveal
          delay={0}
          className="grid gap-8 border-t border-ink/15 pt-8 md:grid-cols-2 lg:grid-cols-3 lg:gap-12"
        >
          <h2
            id="education-heading"
            className="type-subhead text-ink md:col-span-2 lg:col-span-1"
          >
            Education
          </h2>

          <div>
            <h3 className="text-lg font-extrabold text-ink">
              BS in Information Technology
            </h3>
            <p className="text-base text-ink">
              Adventist University of the Philippines (AUP), Silang, Cavite
            </p>
            <p className="text-base text-muted">
              Graduating March 2027 · GPA 3.50/4.00
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-extrabold text-ink">Leadership</h3>
            <div>
              <p className="text-base text-ink">
                Head Technical Director, Central Student Council
              </p>
              <p className="text-base text-muted">2025–2026</p>
            </div>
            <div>
              <p className="text-base text-ink">
                Technical Director, Silang Memoir yearbook
              </p>
              <p className="text-base text-muted">2025–2026</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
