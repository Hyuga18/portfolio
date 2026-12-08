import { CopyEmail } from "@/components/CopyEmail";
import { Reveal } from "@/components/Reveal";
import { PERSON } from "@/lib/site";

export function Contact() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="surface-band mt-20 py-14 sm:mt-28 sm:py-20 lg:mt-36 lg:py-24"
    >
      <div className="page-wrap">
        <Reveal delay={0} className="space-y-5">
          {/* Poster size from md up; the shared --poster-size is sized so this fits in two lines. */}
          <h2
            id="contact-heading"
            className="type-display md:type-poster text-ink"
          >
            Let’s build the next one.
          </h2>
          <p className="type-subhead font-semibold text-ink">
            {PERSON.role} · {PERSON.availability}
          </p>
        </Reveal>

        <Reveal
          delay={1}
          className="mt-10 border-t border-ink/15 pt-8 sm:mt-14"
        >
          <CopyEmail email={PERSON.email} />
        </Reveal>

        <Reveal delay={2} className="mt-8">
          <ul className="flex flex-wrap items-center gap-x-8 gap-y-2">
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
