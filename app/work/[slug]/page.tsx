import type { MDXComponents } from "mdx/types";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { Nav } from "@/components/Nav";
import { StackMark } from "@/components/StackMark";
import { Footer } from "@/components/sections/Footer";
import {
  getProject,
  isCaseStudy,
  listProjects,
  nextProject,
  type CaseStudyProject,
} from "@/content/projects";
import { PERSON } from "@/lib/site";
import { createMDXComponents } from "@/mdx-components";

const PLACEHOLDER_SLUG = "__placeholder__";

const LAYER_LABELS = {
  interface: "Interface",
  api: "API",
  data: "Data",
} as const;

const CASE_STUDY_SECTIONS = [
  { id: "the-problem", label: "The problem" },
  { id: "what-i-built", label: "What I built" },
  { id: "the-hardest-part", label: "The hardest part" },
  { id: "what-id-do-next", label: "What I’d do next" },
] as const;

export const ensureStatic = "navigation";
// Awaiting params outside Suspense keeps invalid/draft slugs returning HTTP 404 instead of a 200 shell.
export const instant = false;

function getCaseStudy(slug: string): CaseStudyProject | undefined {
  const project = getProject(slug);
  return project && isCaseStudy(project) ? project : undefined;
}

export function generateStaticParams(): { slug: string }[] {
  const slugs = listProjects()
    .filter((project) => project.caseStudy)
    .map((project) => ({ slug: project.slug }));

  // Next.js 16 cacheComponents requires at least one static param at build time;
  // when every case study is a draft in production, the placeholder triggers notFound().
  return slugs.length > 0 ? slugs : [{ slug: PLACEHOLDER_SLUG }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getCaseStudy(slug);
  if (!project) {
    return {};
  }

  const title = `${project.name} · ${PERSON.name}`;
  const path = `/work/${project.slug}`;
  const socialImage = {
    url: project.screenshot.src,
    width: project.screenshot.width,
    height: project.screenshot.height,
    alt: project.screenshot.alt,
  };

  return {
    title,
    description: project.summary,
    alternates: {
      canonical: path,
    },
    openGraph: {
      type: "article",
      locale: "en_US",
      siteName: PERSON.name,
      url: path,
      title,
      description: project.summary,
      images: [socialImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: project.summary,
      images: [socialImage],
    },
  };
}

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getCaseStudy(slug);

  if (!project) {
    notFound();
  }

  const { default: CaseStudyBody } = (await import(
    `@/content/work/${project.slug}.mdx`
  )) as { default: ComponentType<{ components?: MDXComponents }> };

  const mdxComponents = createMDXComponents(project.slug);
  const next = nextProject(project.slug);

  return (
    <div className="flex flex-1 flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-5 focus:top-5 focus:z-50 focus:bg-accent focus:px-4 focus:py-3 focus:text-base focus:font-semibold focus:text-accent-ink"
      >
        Skip to content
      </a>

      <Nav homeHref="/" />

      <main id="main-content" className="flex-1">
        <section
          aria-labelledby="case-study-heading"
          className="ground-band pt-8 pb-14 sm:pt-12 sm:pb-20"
        >
          <div className="page-wrap">
            <Link href="/#work" className="link-action">
              Back to selected work
            </Link>

            <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-12">
              <div className="flex flex-wrap items-center gap-4 sm:gap-5 lg:col-span-7">
                <h1 id="case-study-heading" className="type-display text-ink">
                  {project.name}
                </h1>
                <div className="inline-flex items-center gap-3">
                  <StackMark
                    layers={project.layers}
                    size={44}
                    className="shrink-0"
                  />
                  <span className="text-base font-semibold text-muted">
                    {project.layers
                      .map((layer) => LAYER_LABELS[layer])
                      .join(" · ")}
                  </span>
                </div>
              </div>

              <p className="max-w-[46ch] text-lg leading-[1.55] text-muted lg:col-span-5">
                {project.summary}
              </p>
            </div>

            <div className="surface-band mt-10 aspect-[16/10] overflow-hidden sm:mt-12">
              <Image
                src={project.screenshot.src}
                alt={project.screenshot.alt}
                width={project.screenshot.width}
                height={project.screenshot.height}
                preload
                sizes="(min-width: 1440px) 1328px, 100vw"
                className="h-full w-full object-cover object-top [[data-theme=dark]_&]:brightness-[0.94]"
              />
            </div>
          </div>
        </section>

        <section aria-label="Project details" className="surface-band py-10 sm:py-12">
          <div className="page-wrap">
            <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
              <div>
                <dt className="text-base font-semibold text-muted">Role</dt>
                <dd className="mt-1 text-base text-ink">{project.role}</dd>
              </div>
              <div>
                <dt className="text-base font-semibold text-muted">Team</dt>
                <dd className="mt-1 text-base text-ink">{project.team}</dd>
              </div>
              <div>
                <dt className="text-base font-semibold text-muted">Stack</dt>
                <dd className="mt-1 text-base text-ink">
                  {project.stack.join(", ")}
                </dd>
              </div>
              <div>
                <dt className="text-base font-semibold text-muted">Dates</dt>
                <dd className="mt-1 text-base text-ink">{project.dates}</dd>
              </div>
            </dl>

            {(project.live || project.repo) && (
              <div className="mt-8 flex flex-wrap items-center gap-6">
                {project.live && (
                  <a
                    href={project.live}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                  >
                    Open the live site
                  </a>
                )}

                {project.repo && (
                  <a
                    href={project.repo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-action"
                  >
                    View source
                  </a>
                )}
              </div>
            )}
          </div>
        </section>

        <article
          aria-label={`${project.name} case study`}
          className="ground-band py-16 sm:py-24"
        >
          <div className="page-wrap grid gap-12 lg:grid-cols-12">
            <nav
              aria-label="Case study sections"
              className="hidden lg:col-span-3 lg:block"
            >
              <ul className="sticky top-10 space-y-1">
                {CASE_STUDY_SECTIONS.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${project.slug}-${section.id}`}
                      className="inline-flex min-h-11 items-center text-base font-semibold text-muted transition-colors duration-150 hover:text-accent motion-reduce:transition-none"
                    >
                      {section.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="min-w-0 lg:col-span-9">
              <CaseStudyBody components={mdxComponents} />
            </div>
          </div>
        </article>

        {next && (
          <section
            aria-labelledby="next-project-heading"
            className="surface-band py-16 sm:py-20"
          >
            <div className="page-wrap flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-4">
                  <h2 id="next-project-heading" className="type-display text-ink">
                    Next: {next.name}
                  </h2>
                  <StackMark
                    layers={next.layers}
                    size={36}
                    className="shrink-0"
                  />
                </div>
                <p className="max-w-[54ch] text-lg leading-[1.55] text-muted">
                  {next.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <Link href={`/work/${next.slug}`} className="btn-primary">
                  Read {next.name}
                </Link>
                <a href={PERSON.cvPath} download className="link-action">
                  Download CV
                </a>
                <Link href="/#contact" className="link-action">
                  Contact
                </Link>
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
