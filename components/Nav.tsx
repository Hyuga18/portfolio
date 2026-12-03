import { ThemeToggle } from "@/components/ThemeToggle";

const NAV_LINKS = [
  { href: "#work", label: "Work" },
  { href: "#experience", label: "Experience" },
  { href: "#about", label: "About" },
  { href: "#contact", label: "Contact" },
] as const;

export function Nav() {
  return (
    <header className="relative z-30 w-full">
      <div className="page-wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5 sm:justify-end">
        <nav
          aria-label="Primary"
          className="flex flex-wrap items-center gap-x-6 gap-y-2"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="inline-flex min-h-11 items-center text-base font-semibold text-ink underline-offset-4 transition-colors duration-150 hover:text-muted hover:underline motion-reduce:transition-none"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
