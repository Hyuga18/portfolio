import Image from "next/image";
import { Reveal } from "@/components/Reveal";
import { publicAssetExists } from "@/lib/public-asset";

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

function resolvePortraitSrc(): string | null {
  if (publicAssetExists("/me-portrait.jpg")) {
    return "/me-portrait.jpg";
  }
  if (publicAssetExists("/me.png")) {
    return "/me.png";
  }
  return null;
}

export function About() {
  const portraitSrc = resolvePortraitSrc();

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="surface-band py-20 sm:py-28"
    >
      <div className="page-wrap">
        <Reveal delay={0}>
          <h2 id="about-heading" className="type-display text-ink">
            About and skills
          </h2>
        </Reveal>

        <div className="mt-14 grid gap-12 lg:mt-20 lg:grid-cols-12 lg:gap-16">
          <div className="space-y-8 lg:col-span-5">
            {/* Portrait slot: renders /me-portrait.jpg or /me.png once added in Task 5 */}
            {portraitSrc && (
              <Reveal delay={2}>
                <div className="ground-band relative aspect-[4/5] w-full max-w-sm overflow-hidden">
                  <Image
                    src={portraitSrc}
                    alt="Portrait of Meinard Ga"
                    fill
                    sizes="(min-width: 448px) 24rem, calc(100vw - 2.5rem)"
                    className="object-cover object-top"
                  />
                </div>
              </Reveal>
            )}

            {/* DRAFT: Meinard writes this */}
            <Reveal delay={1}>
              <p className="max-w-prose text-lg leading-[1.55] text-ink">
                I am a full-stack developer completing a BS in Information
                Technology in March 2027, with internship experience at Tito
                Solutions shipping features across a Jira-style tracker, an
                HRIS, and an awards platform. I build with React and Next.js on
                the frontend and NestJS and PostgreSQL behind them.
              </p>
            </Reveal>
          </div>

          <Reveal delay={1} className="space-y-10 lg:col-span-7">
            <dl className="space-y-6">
              {SKILL_GROUPS.map((group) => (
                <div
                  key={group.label}
                  className="grid gap-1 sm:grid-cols-12 sm:gap-6"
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

            <p className="text-base leading-[1.55] text-muted">
              {CERTIFICATIONS}
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
