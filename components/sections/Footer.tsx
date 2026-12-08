import { PERSON } from "@/lib/site";

export function Footer() {
  return (
    <footer className="page-wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-6 text-base text-muted">
      <p>© 2026 {PERSON.name}</p>
      {/* "#top" scrolls to the top of the document natively when no element has that id. */}
      <a href="#top" className="link-action">
        Back to top
      </a>
    </footer>
  );
}
