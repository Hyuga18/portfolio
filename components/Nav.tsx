import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { PERSON } from "@/lib/site";

const NAV_LINKS = [
  { href: "#work", label: "Work" },
  { href: "#experience", label: "Experience" },
  { href: "#about", label: "About" },
  { href: "#contact", label: "Contact" },
] as const;

type NavProps = {
  homeHref?: string;
};

export function Nav({ homeHref }: NavProps = {}) {
  const linkClassName =
    "inline-flex min-h-11 min-w-11 items-center justify-center text-base font-semibold max-[359px]:text-sm text-ink underline-offset-4 transition-colors duration-150 hover:text-accent hover:underline focus-visible:transition-none motion-reduce:transition-none";

  return (
    <header className="relative z-30 w-full">
      <div
        className={`page-wrap flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-5 sm:gap-x-6 ${
          homeHref ? "" : "sm:justify-end"
        }`}
      >
        {homeHref && (
          <Link
            href={homeHref}
            className="inline-flex min-h-11 items-center text-base font-extrabold tracking-[-0.02em] text-ink transition-colors duration-150 hover:text-accent motion-reduce:transition-none"
          >
            {PERSON.name}
          </Link>
        )}

        <div
          className={`flex flex-wrap items-center gap-x-2 gap-y-2 max-[359px]:gap-x-1 sm:gap-x-6 ${
            homeHref ? "" : "w-full justify-between sm:w-auto"
          }`}
        >
          <nav
            aria-label="Primary"
            className="flex flex-wrap items-center gap-x-2 gap-y-1 max-[359px]:gap-x-1 sm:gap-x-5"
          >
            {NAV_LINKS.map((link) =>
              homeHref ? (
                <Link
                  key={link.href}
                  href={`${homeHref}${link.href}`}
                  className={linkClassName}
                >
                  {link.label}
                </Link>
              ) : (
                <a key={link.href} href={link.href} className={linkClassName}>
                  {link.label}
                </a>
              ),
            )}
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
