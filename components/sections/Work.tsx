import Image from "next/image";
import Link from "next/link";
import { listProjects } from "@/content/projects";
import { publicAssetExists } from "@/lib/public-asset";

export function Work() {
  const projects = listProjects();
  const featured = projects.filter((project) => project.caseStudy);
  const other = projects.filter((project) => !project.caseStudy);

  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      className="surface-band py-20 sm:py-28"
    >
      <div className="page-wrap">
        <h2 id="work-heading" className="type-display text-ink">
          Selected work
        </h2>

        {featured.length > 0 && (
          <div className="mt-14 space-y-24 sm:mt-20 sm:space-y-32">
            {featured.map((project) => {
              const headingId = `project-${project.slug}`;
              const hasScreenshot = publicAssetExists(project.screenshot.src);

              return (
                <article
                  key={project.slug}
                  className="grid gap-8 lg:min-h-[75svh] lg:grid-cols-12 lg:items-center lg:gap-12"
                >
                  <div className="ground-band aspect-[16/10] overflow-hidden lg:col-span-7">
                    {hasScreenshot && (
                      <Image
                        src={project.screenshot.src}
                        alt={project.screenshot.alt}
                        width={1440}
                        height={900}
                        sizes="(min-width: 1024px) 60vw, 100vw"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>

                  <div className="space-y-5 lg:col-span-5">
                    <h3 id={headingId} className="type-display text-ink">
                      {project.name}
                    </h3>

                    <p className="max-w-prose text-lg leading-[1.5] text-ink">
                      {project.summary}
                    </p>

                    <p className="text-base text-muted">
                      {project.role} · {project.stack.join(", ")}
                    </p>

                    <div className="flex flex-wrap items-center gap-6 pt-2">
                      <Link
                        href={`/work/${project.slug}`}
                        aria-describedby={headingId}
                        className="btn-primary"
                      >
                        Read the case study
                      </Link>

                      {project.live && (
                        <a
                          href={project.live}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-describedby={headingId}
                          className="link-action"
                        >
                          Open the live site
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {other.length > 0 && (
          <div
            className={
              featured.length > 0 ? "mt-24 space-y-10" : "mt-12 space-y-10"
            }
          >
            {other.map((project) => (
              <article
                key={project.slug}
                className="ground-band grid gap-4 p-6 sm:p-8 lg:grid-cols-12 lg:items-baseline lg:gap-8"
              >
                <div className="lg:col-span-4">
                  <h3 className="type-subhead text-ink">{project.name}</h3>
                  <p className="mt-1 text-base text-muted">{project.dates}</p>
                </div>

                <div className="space-y-3 lg:col-span-8">
                  <p className="max-w-prose text-lg leading-[1.5] text-ink">
                    {project.summary}
                  </p>
                  <p className="text-base text-muted">
                    {project.role} · {project.stack.join(", ")}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
