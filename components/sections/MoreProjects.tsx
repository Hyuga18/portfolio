import { Reveal } from "@/components/Reveal";
import { listProjects } from "@/content/projects";

export function MoreProjects() {
  const other = listProjects().filter((project) => !project.caseStudy);

  if (other.length === 0) {
    return null;
  }

  return (
    <section
      id="more-projects"
      aria-labelledby="more-projects-heading"
      className="pt-20 sm:pt-28 lg:pt-36"
    >
      <div className="page-wrap">
        <Reveal>
          <h2 id="more-projects-heading" className="type-display text-ink">
            More projects
          </h2>
        </Reveal>

        <Reveal delay={1} className="mt-10 lg:mt-14">
          <ul className="border-b border-ink/15">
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
      </div>
    </section>
  );
}
