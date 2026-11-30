"use client";
import { useState } from "react";
import Link from "next/link";
import type { StudioCategory } from "@/content/studio";
import { Arrow } from "./Chrome";

/** What we build, one category at a time: an index on the left, the examples on the right. */
export function Catalogue({ categories }: { categories: StudioCategory[] }) {
  const [active, setActive] = useState(categories[0].id);
  const current = categories.find((c) => c.id === active) ?? categories[0];
  const index = categories.indexOf(current);

  return (
    <div className="grid gap-8 md:grid-cols-[17rem_1fr] md:gap-14">
      <div role="tablist" aria-label="Categories" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:flex-col md:gap-0 md:overflow-visible md:border-t md:border-rule md:px-0">
        {categories.map((c, i) => {
          const on = c.id === current.id;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls="studio-examples"
              onClick={() => setActive(c.id)}
              className={`flex shrink-0 items-baseline gap-3 rounded-md border px-3.5 py-2 text-left text-[0.85rem] font-semibold transition-colors md:rounded-none md:border-0 md:border-b md:border-rule md:px-0 md:py-4 md:text-[0.95rem] ${
                on ? "border-navy bg-navy text-white md:bg-transparent md:text-navy" : "border-rule bg-white text-[#4a5266] hover:text-navy md:bg-transparent"
              }`}
            >
              <span className={`hidden font-mono text-[0.7rem] md:inline ${on ? "text-clay" : "text-[#9aa0ad]"}`}>{String(i + 1).padStart(2, "0")}</span>
              <span className="whitespace-nowrap md:whitespace-normal">{c.title}</span>
              {on && <span className="ml-auto hidden h-px w-6 self-center bg-clay md:block" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <div id="studio-examples" role="tabpanel" aria-label={current.title}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h3 className="font-display text-[1.6rem] leading-tight sm:text-[1.9rem]">{current.title}</h3>
          <p className="font-mono text-[0.7rem] text-[#9aa0ad]">
            {String(index + 1).padStart(2, "0")} / {String(categories.length).padStart(2, "0")}
          </p>
        </div>
        <p className="mt-1.5 text-[0.92rem] text-[#5b6172]">{current.intro}</p>
        <dl className="mt-6 divide-y divide-rule border-y border-rule">
          {current.examples.map((e) => (
            <div key={e.title} className="grid gap-1 py-4 sm:grid-cols-[13rem_1fr] sm:gap-8 sm:py-5">
              <dt className="text-[0.95rem] font-semibold">{e.title}</dt>
              <dd className="text-[0.9rem] leading-relaxed text-[#4a5266]">{e.does}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[0.8rem] text-[#6b7180]">Examples of what we build on request. Each skill is made for you, around your own documents and way of working.</p>
          <Link href={`/studio/request?category=${current.id}`} className="inline-flex shrink-0 items-center gap-1.5 text-[0.88rem] font-semibold text-clay hover:underline">
            Request a skill like this
            <Arrow />
          </Link>
        </div>
      </div>
    </div>
  );
}
