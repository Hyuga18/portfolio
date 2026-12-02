import { Nav } from "@/components/Nav";
import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { Education } from "@/components/sections/Education";
import { Experience } from "@/components/sections/Experience";
import { Footer } from "@/components/sections/Footer";
import { Work } from "@/components/sections/Work";
import { PERSON } from "@/lib/site";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-5 focus:top-5 focus:z-50 focus:bg-accent focus:px-4 focus:py-3 focus:text-base focus:font-semibold focus:text-accent-ink"
      >
        Skip to content
      </a>

      <Nav />

      <main id="main-content" className="flex-1">
        {/* Temporary static hero until Task 5 builds components/hero/Hero.tsx */}
        <section
          aria-labelledby="hero-heading"
          className="page-wrap flex min-h-[75svh] flex-col justify-end pb-16 pt-12"
        >
          <h1 id="hero-heading" className="type-poster text-ink">
            {PERSON.name}
          </h1>
          <p className="mt-6 max-w-prose text-lg font-semibold text-muted">
            {PERSON.role} · {PERSON.availability}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <a href="#work" className="btn-primary">
              See selected work
            </a>
            <a href={PERSON.cvPath} download className="link-action">
              Download CV
            </a>
          </div>
        </section>

        <Work />
        <Experience />
        <About />
        <Education />
        <Contact />
      </main>

      <Footer />
    </div>
  );
}
