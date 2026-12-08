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
      className="pt-20 sm:pt-28 lg:pt-36"
    >
      <div className="page-wrap">
        <Reveal delay={0}>
          <h2 id="work-heading" className="type-display text-ink">
            Selected work
          </h2>
        </Reveal>

        {featured.length > 0 && (
          <div className="mt-12 space-y-16 sm:mt-16 sm:space-y-24">
            {featured.map((project, index) => {
              // Panels alternate sides on desktop: image left, then image right.
              const flip = index % 2 === 1;
              const headingId = `project-${project.slug}`;
              const hasCaseStudy = Boolean(getProject(project.slug));
              const screenshotFrame = (
                <div className="aspect-[16/10] overflow-hidden bg-surface outline-1 -outline-offset-1 outline-ink/15">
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
                  <Reveal
                    delay={2}
                    className={
                      flip ? "lg:col-span-7 lg:col-start-6 lg:row-start-1" : "lg:col-span-7"
                    }
                  >
                    {hasCaseStudy ? (
                      <Link
                        href={`/work/${project.slug}`}
                        aria-label={`Read the ${project.name} case study`}
                        tabIndex={-1}
                        className="group block"
                      >
                        {screenshotFrame}
                      </Link>
                    ) : (
                      screenshotFrame
                    )}
                  </Reveal>

                  <Reveal
                    delay={1}
                    className={`space-y-5 lg:col-span-5 ${flip ? "lg:col-start-1 lg:row-start-1" : ""}`}
                  >
                    <div className="space-y-2">
                      <h3 id={headingId} className="type-display text-ink">
                        {project.name}
                      </h3>
                      <p className="text-base text-muted">{project.dates}</p>
                    </div>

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
          <Reveal delay={1}>
            <ul
              aria-label="More projects"
              className={`border-b border-ink/15 ${featured.length > 0 ? "mt-16 sm:mt-24" : "mt-12"}`}
            >
              {other.map((project) => {
                const headingId = `project-${project.slug}`;

                return (
                  <li
                    key={project.slug}
                    className="grid gap-3 border-t border-ink/15 py-7 sm:py-8 lg:grid-cols-12 lg:items-baseline lg:gap-8"
                  >
                    <div className="lg:col-span-4">
                      <h3 id={headingId} className="type-subhead text-ink">
                        {project.name}
                      </h3>
                      <p className="mt-1 text-base text-muted">
                        {project.dates}
                      </p>
                    </div>

                    <div className="space-y-2 lg:col-span-8">
                      <p className="max-w-prose text-lg leading-[1.5] text-ink">
                        {project.summary}
                      </p>
                      <p className="max-w-prose text-base text-muted">
                        {project.role} · {project.team} · {project.stack.join(", ")}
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
                  </li>
                );
              })}
            </ul>
          </Reveal>
        )}
      </div>
    </section>
  );
}
