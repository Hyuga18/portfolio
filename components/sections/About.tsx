import Image from "next/image";
import { Reveal } from "@/components/Reveal";
import { PERSON } from "@/lib/site";

const SKILL_GROUPS = [
  {
    label: "Languages",
    items: "TypeScript, JavaScript, Java, SQL",
  },
  {
    label: "Frontend",
    items:
      "React, Next.js, TanStack Start (Router, Query), Tailwind CSS, HTML, CSS, Vite",
  },
  {
    label: "Backend and databases",
    items:
      "Node.js, NestJS, Spring Boot, REST APIs, PostgreSQL (PostGIS), MySQL, Drizzle ORM, Supabase",
  },
  {
    label: "Testing and tools",
    items: "Jest, Vitest, Playwright, Git, GitHub, GitLab, Linux, Bash",
  },
  {
    label: "AI-assisted development",
    items:
      "Claude Code, Codex, GitHub Copilot CLI; custom skills and plugins, agent-based code review",
  },
] as const;

const CERTIFICATIONS =
  "Certifications (Certiport): Generative AI Foundations (2026), Network Security (2026), Networking (2024), HTML and CSS (2024).";

export function About() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="pt-20 sm:pt-28 lg:pt-36"
    >
      <div className="page-wrap">
        <Reveal delay={0}>
          <h2 id="about-heading" className="type-display text-ink">
            About and skills
          </h2>
        </Reveal>

        <div className="mt-10 grid gap-12 lg:mt-14 lg:grid-cols-12 lg:gap-16">
          <Reveal delay={1} className="space-y-7 lg:col-span-5">
            <div className="flex items-center gap-4">
              <div className="relative aspect-square w-[5.5rem] shrink-0 overflow-hidden bg-surface">
                <Image
                  src="/me-portrait.jpg"
                  alt=""
                  width={800}
                  height={1000}
                  sizes="300px"
                  className="absolute top-[-52%] left-[-114%] h-auto w-[340%] max-w-none grayscale"
                />
              </div>
              <p className="text-base font-semibold leading-[1.35] text-ink">
                {PERSON.name}
                <span className="block text-muted">{PERSON.role}</span>
              </p>
            </div>

            <p className="max-w-prose text-lg leading-[1.55] text-ink">
              I like building products from the database schema up to the last
              interaction detail. Most of my week goes into shipping full-stack
              web apps with React, Next.js, TanStack Start, NestJS, and
              PostgreSQL, with a focus on accessible interfaces, quiet motion,
              automated tests, and security checks. Outside my internship at
              Tito Solutions, I build local tools for Cavite and experiment
              with Three.js.
            </p>
          </Reveal>

          <Reveal delay={2} className="lg:col-span-7">
            <dl className="border-b border-ink/15">
              {SKILL_GROUPS.map((group) => (
                <div
                  key={group.label}
                  className="grid gap-1 border-t border-ink/15 py-4 sm:grid-cols-12 sm:gap-6"
                >
                  <dt className="text-base font-semibold text-muted sm:col-span-4">
                    {group.label}
                  </dt>
                  <dd className="text-base leading-[1.55] text-ink sm:col-span-8">
                    {group.items}
                  </dd>
                </div>
              ))}
            </dl>

            <p className="mt-5 text-base leading-[1.55] text-muted">
              {CERTIFICATIONS}
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
