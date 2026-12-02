import { PERSON } from "@/lib/site";

export function Footer() {
  return (
    <footer className="py-12 sm:py-16">
      <div className="page-wrap">
        <p className="type-poster text-ink">{PERSON.name}</p>
        <p className="mt-6 text-base text-muted">© 2026 {PERSON.name}</p>
      </div>
    </footer>
  );
}
