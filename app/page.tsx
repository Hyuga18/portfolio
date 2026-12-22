import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { Hero } from "@/components/hero/Hero";
import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { Education } from "@/components/sections/Education";
import { Experience } from "@/components/sections/Experience";
import { Footer } from "@/components/sections/Footer";
import { MoreProjects } from "@/components/sections/MoreProjects";
import { Stack } from "@/components/sections/Stack";
import { Work } from "@/components/sections/Work";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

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
        <Hero />
        <Stack />
        <Work />
        <Experience />
        <MoreProjects />
        <About />
        <Education />
        <Contact />
      </main>

      <Footer />
    </div>
  );
}
