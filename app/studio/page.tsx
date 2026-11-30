import Link from "next/link";
import { CATEGORIES, FAQ, PACKAGE, PROCESS } from "@/content/studio";
import { Arrow, Eyebrow, StudioHeader, Tick, btnDark, btnLine, wrap } from "@/components/studio/Chrome";
import { HeroDesk, IdeaNote, PackageCard } from "@/components/studio/Documents";
import { Catalogue } from "@/components/studio/Catalogue";

export const metadata = { title: { absolute: "AI Skills Studio · TechSkillNow" } };

const principles = [
  { title: "Reviewed by people", text: "A member of the team reads every request and replies personally." },
  { title: "Quoted before you pay", text: "You see the scope, price and delivery date before committing." },
  { title: "Tested before delivery", text: "Each skill is tested against the requirements you approved." },
];

export default function StudioPage() {
  return (
    <>
      <StudioHeader active="studio" />
      <main>
        {/* Hero */}
        <section className="border-b border-rule bg-paper">
          <div className={`${wrap} grid items-center gap-12 pb-12 pt-10 md:grid-cols-[1fr_1.05fr] md:gap-12 md:pb-20 md:pt-16`}>
            <div>
              <Eyebrow>AI Skills Studio by TechSkillNow</Eyebrow>
              <h1 className="font-display mt-5 text-[2.5rem] leading-[1.04] tracking-[-0.02em] sm:text-[3.4rem] lg:text-[3.9rem]">
                Tell us what you need. <span className="italic text-clay">We&apos;ll build the skill for you.</span>
              </h1>
              <p className="mt-6 max-w-xl text-[1rem] leading-relaxed text-[#464e63]">
                Need an AI assistant that understands your workflow, helps with your daily tasks or handles a specialised job? Tell us what you have in mind. Our team will review your
                requirements, develop the skill and deliver it ready for use.
              </p>
              <div className="mt-8 flex flex-col gap-3 min-[440px]:flex-row">
                <Link href="/studio/request" className={btnDark}>
                  Request a Custom Skill
                  <Arrow />
                </Link>
                <a href="#what-we-build" className={btnLine}>
                  Explore What We Build
                </a>
              </div>
              <p className="mt-6 text-[0.8rem] text-[#6b7180]">No payment to send a request. You only pay after approving a quotation.</p>
            </div>
            <HeroDesk />
          </div>
        </section>

        {/* Principles */}
        <section className="border-b border-rule bg-[#fbf9f4]">
          <div className={`${wrap} grid gap-6 py-8 sm:grid-cols-3 sm:gap-10 md:py-10`}>
            {principles.map((p) => (
              <div key={p.title} className="flex gap-3">
                <Tick className="mt-1 h-4 w-4 shrink-0 text-clay" />
                <div>
                  <p className="text-[0.92rem] font-semibold">{p.title}</p>
                  <p className="mt-0.5 text-[0.84rem] leading-relaxed text-[#5b6172]">{p.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* What we build */}
        <section id="what-we-build" className="scroll-mt-16 py-14 md:py-24">
          <div className={wrap}>
            <div className="grid gap-4 md:grid-cols-[1fr_1fr] md:items-end md:gap-14">
              <div>
                <Eyebrow>What we build</Eyebrow>
                <h2 className="font-display mt-4 text-[2rem] leading-[1.08] tracking-tight sm:text-[2.7rem]">What can we build for you?</h2>
              </div>
              <p className="max-w-lg text-[0.95rem] leading-relaxed text-[#5b6172]">
                From everyday productivity to specialised professional workflows, our team builds practical AI skills around the way you work.
              </p>
            </div>
            <div className="mt-10 md:mt-14">
              <Catalogue categories={CATEGORIES} />
            </div>
          </div>
        </section>

        {/* Your own idea */}
        <section className="bg-navy text-white">
          <div className={`${wrap} grid items-center gap-10 py-14 md:grid-cols-[1fr_1fr] md:gap-16 md:py-24`}>
            <div>
              <Eyebrow light>Your own idea</Eyebrow>
              <h2 className="font-display mt-4 text-[2rem] leading-[1.08] tracking-tight sm:text-[2.7rem]">Something different in mind?</h2>
              <p className="mt-5 max-w-lg text-[0.98rem] leading-relaxed text-[#c7cde0]">
                Perhaps you have a task you repeat every day. Maybe you have an idea for a specialised assistant that does not exist yet. Describe it to us. We&apos;ll assess what is
                possible and get back to you.
              </p>
              <Link href="/studio/request?category=other" className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-md bg-white px-6 text-[0.92rem] font-semibold text-navy hover:bg-paper">
                Describe Your Idea
                <Arrow />
              </Link>
            </div>
            <IdeaNote />
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-16 py-14 md:py-24">
          <div className={wrap}>
            <Eyebrow>How it works</Eyebrow>
            <h2 className="font-display mt-4 max-w-2xl text-[2rem] leading-[1.08] tracking-tight sm:text-[2.7rem]">From your first message to a finished skill.</h2>
            <ol className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 md:mt-14 lg:grid-cols-3">
              {PROCESS.map((s, i) => (
                <li key={s.title} className="border-t-2 border-navy pt-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-display text-[2.2rem] leading-none text-clay">{String(i + 1).padStart(2, "0")}</span>
                    {i === 3 && <span className="rounded-sm bg-clay-soft px-2 py-0.5 text-[0.68rem] font-bold uppercase tracking-[0.1em] text-clay">50% deposit</span>}
                    {i === 5 && <span className="rounded-sm bg-clay-soft px-2 py-0.5 text-[0.68rem] font-bold uppercase tracking-[0.1em] text-clay">50% balance</span>}
                  </div>
                  <p className="mt-4 text-[1.02rem] font-semibold">{s.title}</p>
                  <p className="mt-1.5 text-[0.88rem] leading-relaxed text-[#5b6172]">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Delivery and pricing */}
        <section className="border-y border-rule bg-paper">
          <div className={`${wrap} grid gap-12 py-14 md:grid-cols-[1.1fr_1fr] md:gap-16 md:py-24`}>
            <div>
              <Eyebrow>Delivery and pricing</Eyebrow>
              <h2 className="font-display mt-4 text-[2rem] leading-[1.08] tracking-tight sm:text-[2.5rem]">A quotation for your request, not a price list.</h2>
              <div className="mt-8 grid gap-8 sm:grid-cols-2">
                <div>
                  <p className="font-display text-[2.6rem] leading-none">3 to 5 days</p>
                  <p className="mt-2 text-[0.88rem] leading-relaxed text-[#5b6172]">
                    Our target for standard, clearly scoped requests, counted from your approval and confirmed deposit. Complex projects can take longer, and we tell you before you pay.
                  </p>
                </div>
                <div>
                  <p className="font-display text-[2.6rem] leading-none">50 / 50</p>
                  <p className="mt-2 text-[0.88rem] leading-relaxed text-[#5b6172]">
                    Half to begin development, half before the final download. Pay by MTN Mobile Money or Orange Money.
                  </p>
                </div>
              </div>
              <p className="mt-8 max-w-xl border-l-2 border-clay pl-4 text-[0.9rem] leading-relaxed">
                Every request is assessed before we quote. Your quotation lists exactly what is included, so you know what you will receive before you commit.
              </p>
            </div>
            <div>
              <p className="text-[0.95rem] font-semibold">What a finished skill can include</p>
              <p className="mt-1 text-[0.84rem] text-[#5b6172]">Depending on the scope we agree with you:</p>
              <ul className="mt-5 divide-y divide-rule border-y border-rule">
                {PACKAGE.map((x) => (
                  <li key={x} className="flex gap-3 py-3 text-[0.9rem]">
                    <Tick className="mt-1 h-4 w-4 shrink-0 text-clay" />
                    {x}
                  </li>
                ))}
              </ul>
              <PackageCard className="mt-8 hidden sm:block" />
              <p className="mt-4 text-[0.78rem] leading-relaxed text-[#6b7180]">
                We are honest about where a skill works. One built for a particular platform may not behave the same way elsewhere, and your package says so.
              </p>
            </div>
          </div>
        </section>

        {/* Questions */}
        <section id="questions" className="scroll-mt-16 py-14 md:py-24">
          <div className={`${wrap} grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:gap-14`}>
            <div>
              <Eyebrow>Questions</Eyebrow>
              <h2 className="font-display mt-4 text-[2rem] leading-[1.08] tracking-tight sm:text-[2.5rem]">Before you ask</h2>
            </div>
            <div className="divide-y divide-rule border-y border-rule">
              {FAQ.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[0.95rem] font-semibold">
                    {f.q}
                    <span className="text-[1.3rem] font-normal leading-none text-clay transition-transform group-open:rotate-45" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <p className="pb-5 pr-8 text-[0.9rem] leading-relaxed text-[#4a5266]">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final call */}
        <section className="border-t border-rule bg-paper">
          <div className={`${wrap} flex flex-col gap-6 py-14 md:flex-row md:items-end md:justify-between md:py-20`}>
            <div>
              <h2 className="font-display max-w-2xl text-[2rem] leading-[1.08] tracking-tight sm:text-[2.6rem]">Describe the task. We&apos;ll take it from there.</h2>
              <p className="mt-3 max-w-xl text-[0.95rem] text-[#5b6172]">It takes about five minutes. A member of the team will read your request and contact you personally.</p>
            </div>
            <Link href="/studio/request" className={`${btnDark} shrink-0`}>
              Request a Custom Skill
              <Arrow />
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
