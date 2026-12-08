import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import {
  PROJECTS,
  getProject,
  isCaseStudy,
  listProjects,
} from "@/content/projects";

export function Work() {
  // Featured panels stay visible in production with live screenshots; getProject() gates draft case-study links in production.
  const featured = PROJECTS.filter(isCaseStudy);
  const other = listProjects().filter((project) => !project.caseStudy);

  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      className="surface-band py-20 sm:py-28"
    >
      <div className="page-wrap">
        <Reveal delay={0}>
          <h2 id="work-heading" className="type-display text-ink">
            Selected work
          </h2>
        </Reveal>

        {featured.length > 0 && (
          <div className="mt-12 space-y-16 sm:mt-16 sm:space-y-24">
            {featured.map((project) => {
              const headingId = `project-${project.slug}`;
              const hasCaseStudy = Boolean(getProject(project.slug));
              const screenshotFrame = (
                <div className="ground-band aspect-[16/10] overflow-hidden">
                  <div data-reveal-scale="" className="h-full w-full">
                    <Image
                      src={project.screenshot.src}
                      alt={project.screenshot.alt}
                      width={project.screenshot.width}
                      height={project.screenshot.height}
                      sizes="(min-width: 1440px) 760px, (min-width: 1024px) 58vw, 100vw"
                      className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.015] motion-reduce:transition-none motion-reduce:group-hover:scale-100 [[data-theme=dark]_&]:brightness-[0.94]"
                    />
                  </div>
                </div>
              );

              return (
                <article
                  key={project.slug}
                  className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12"
                >
                  <Reveal delay={2} className="lg:col-span-7">
                    {hasCaseStudy ? (
                      <Link
                        href={`/work/${project.slug}`}
                        aria-label={`Read the ${project.name} case study`}
                        className="group block"
                      >
                        {screenshotFrame}
                      </Link>
                    ) : (
                      screenshotFrame
                    )}
                  </Reveal>

                  <Reveal delay={1} className="space-y-5 lg:col-span-5">
                    <h3 id={headingId} className="type-display text-ink">
                      {project.name}
                    </h3>

                    <p className="max-w-prose text-lg leading-[1.5] text-ink">
                      {project.summary}
                    </p>

                    <p className="text-base text-muted">
                      {project.role} · {project.team} · {project.stack.join(", ")}
                    </p>

                    <div className="flex flex-wrap items-center gap-6 pt-2">
                      {hasCaseStudy && (
                        <Link
                          href={`/work/${project.slug}`}
                          aria-describedby={headingId}
                          className="btn-primary"
                        >
                          Read the case study
                        </Link>
                      )}

                      {project.live && (
                        <a
                          href={project.live}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-describedby={headingId}
                          className={
                            hasCaseStudy ? "link-action" : "btn-primary"
                          }
                        >
                          Open the live site
                        </a>
                      )}
                    </div>
                  </Reveal>
                </article>
              );
            })}
          </div>
        )}

        {other.length > 0 && (
          <div
            className={
              featured.length > 0 ? "mt-16 space-y-8 sm:mt-20" : "mt-12 space-y-8"
            }
          >
            {other.map((project) => {
              const headingId = `project-${project.slug}`;

              return (
                <Reveal key={project.slug} delay={1}>
                  <article className="ground-band grid gap-4 p-6 sm:p-8 lg:grid-cols-12 lg:items-baseline lg:gap-8">
                    <div className="lg:col-span-4">
                      <h3 id={headingId} className="type-subhead text-ink">
                        {project.name}
                      </h3>
                      <p className="mt-1 text-base text-muted">
                        {project.dates}
                      </p>
                    </div>

                    <div className="space-y-3 lg:col-span-8">
                      <p className="max-w-prose text-lg leading-[1.5] text-ink">
                        {project.summary}
                      </p>
                      <p className="text-base text-muted">
                        {project.role} · {project.team} ·{" "}
                        {project.stack.join(", ")}
                      </p>
                      {project.repo && (
                        <div className="pt-1">
                          <a
                            href={project.repo}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-describedby={headingId}
                            className="link-action"
                          >
                            View source
                          </a>
                        </div>
                      )}
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
