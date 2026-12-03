import { Reveal } from "@/components/Reveal";
import { PERSON } from "@/lib/site";

export function Footer() {
  return (
    <footer className="py-12 sm:py-16">
      <div className="page-wrap">
        <Reveal delay={0}>
          <p className="type-poster text-ink">{PERSON.name}</p>
        </Reveal>
        <Reveal delay={1}>
          <p className="mt-6 text-base text-muted">© 2026 {PERSON.name}</p>
        </Reveal>
      </div>
    </footer>
  );
}
