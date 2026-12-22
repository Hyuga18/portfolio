"use client";

import { useState } from "react";
import { Reveal } from "@/components/Reveal";
import { StackView } from "@/components/stack/StackView";
import type { StackLayerIndex } from "@/components/stack/motion";

const LAYERS = [
  {
    index: 0,
    name: "Interface",
    value: "4s → 0",
    result:
      "Backlogs with 1,000+ tickets used to freeze for four seconds. Batched infinite scroll and filtering in the browser removed it.",
    source: "Ticketo",
  },
  {
    index: 1,
    name: "API",
    value: "~50×",
    result:
      "Fewer database calls on the Jira CSV import, which checks for errors and duplicates before it writes anything.",
    source: "Ticketo",
  },
  {
    index: 2,
    name: "Data",
    value: "5",
    result:
      "Tables closed to anonymous writes after I audited the row-level security behind a live sports scoreboard.",
    source: "CSC L.I.V.E.",
  },
] as const;

export function Stack() {
  const [active, setActive] = useState<StackLayerIndex | null>(null);

  return (
    <section
      id="stack"
      aria-labelledby="stack-heading"
      className="pt-20 sm:pt-28 lg:pt-36"
    >
      <div className="page-wrap">
        <Reveal className="space-y-4">
          <h2 id="stack-heading" className="type-display text-ink">
            How I build
          </h2>
          <p className="max-w-prose text-lg leading-[1.5] text-muted">
            Most products have the same three layers, and I work in all of
            them. Here is one result from each.
          </p>
        </Reveal>

        <div className="mt-6 grid items-center gap-6 lg:mt-4 lg:grid-cols-12 lg:gap-12">
          <div className="-mx-4 aspect-square max-w-[42rem] sm:mx-auto sm:w-full lg:col-span-6 lg:-my-8">
            <StackView activeLayer={active} onLayerHover={setActive} />
          </div>

          <Reveal delay={1} className="lg:col-span-6">
            <ul className="border-b border-ink/15">
              {LAYERS.map((layer) => (
                <li
                  key={layer.name}
                  data-active={active === layer.index || undefined}
                  onPointerEnter={() => setActive(layer.index)}
                  onPointerLeave={() => setActive(null)}
                  className="group grid gap-x-8 gap-y-2 border-t border-ink/15 py-6 sm:grid-cols-[13rem_1fr] lg:grid-cols-[clamp(11rem,17.5vw,16rem)_1fr] lg:py-7"
                >
                  <div>
                    <h3 className="text-base font-semibold text-muted transition-colors duration-150 group-data-active:text-accent motion-reduce:transition-none">
                      {layer.name}
                    </h3>
                    <p className="type-display mt-1 whitespace-nowrap text-ink tabular-nums transition-colors duration-150 group-data-active:text-accent motion-reduce:transition-none">
                      {layer.value}
                    </p>
                  </div>
                  <p className="max-w-prose text-base leading-[1.55] text-ink sm:pt-7">
                    {layer.result}{" "}
                    <span className="block text-muted">{layer.source}</span>
                  </p>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
