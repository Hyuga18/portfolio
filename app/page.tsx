import { ThemeToggle } from "@/components/ThemeToggle";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-end px-6 py-5 sm:px-10">
        <ThemeToggle />
      </header>
      <main className="flex flex-1 flex-col justify-end px-6 pb-12 sm:px-10">
        <h1 className="text-[clamp(3rem,10vw,7.5rem)] font-extrabold leading-[0.86] tracking-[-0.04em]">
          Meinard Ga
        </h1>
        <p className="mt-4 max-w-prose text-base text-muted">
          Full-stack developer · Available full-time from April 2027.
        </p>
      </main>
    </div>
  );
}
