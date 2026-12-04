import { CopyEmail } from "@/components/CopyEmail";
import { Reveal } from "@/components/Reveal";
import { PERSON } from "@/lib/site";

export function Contact() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="surface-band py-20 sm:py-28"
    >
      <div className="page-wrap">
        <Reveal delay={0} className="space-y-3">
          <h2 id="contact-heading" className="type-display text-ink">
            Contact
          </h2>
          <p className="text-lg font-semibold text-muted">
            {PERSON.role} · {PERSON.availability}
          </p>
        </Reveal>

        <Reveal delay={1} className="mt-10 sm:mt-14">
          <CopyEmail email={PERSON.email} />
        </Reveal>

        <Reveal delay={2} className="mt-12">
          <ul className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <li>
              <a href={PERSON.cvPath} download className="link-action">
                Download CV
              </a>
            </li>
            <li>
              <a
                href={PERSON.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="link-action"
              >
                LinkedIn
              </a>
            </li>
            <li>
              <a
                href={PERSON.github}
                target="_blank"
                rel="noopener noreferrer"
                className="link-action"
              >
                GitHub
              </a>
            </li>
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
