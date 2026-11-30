import { CATEGORY_OPTIONS } from "@/content/studio";
import { PLATFORMS, CATEGORY_IDS, MAX_ATTACHMENTS } from "@/lib/studio/model";
import { Eyebrow, StudioHeader, Tick, wrap } from "@/components/studio/Chrome";
import { RequestForm } from "@/components/studio/RequestForm";

export const metadata = { title: "Request a custom skill" };

const next = [
  { title: "We read your request", text: "A member of the team reviews it and may contact you on WhatsApp or by email with questions." },
  { title: "You receive an assessment", text: "What is possible, the proposed scope, a quotation and an estimated delivery date." },
  { title: "You decide", text: "Nothing is charged until you approve the quotation. Development starts after the 50% deposit." },
];

export default async function RequestPage({ searchParams }: PageProps<"/studio/request">) {
  const { category } = await searchParams;
  const initial = typeof category === "string" && (CATEGORY_IDS as readonly string[]).includes(category) ? category : "";

  return (
    <>
      <StudioHeader active="studio" />
      <main className="bg-paper">
        <div className={`${wrap} pb-16 pt-10 md:pb-24 md:pt-14`}>
          <Eyebrow>Request a custom skill</Eyebrow>
          <h1 className="font-display mt-4 max-w-3xl text-[2.2rem] leading-[1.06] tracking-tight sm:text-[3rem]">Tell us what you need, in your own words.</h1>
          <p className="mt-4 max-w-2xl text-[0.98rem] leading-relaxed text-[#4a5266]">
            You do not need to know anything about AI to fill this in. Describe the work and the problem, and we will work out the rest with you.
          </p>

          <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-14">
            <RequestForm
              categories={CATEGORY_OPTIONS}
              platforms={PLATFORMS.map((p) => ({ id: p.id, label: p.label }))}
              initialCategory={initial}
              maxFiles={MAX_ATTACHMENTS}
            />
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-md border border-rule bg-white p-6">
                <p className="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-clay">After you send it</p>
                <ol className="mt-5 space-y-5">
                  {next.map((s, i) => (
                    <li key={s.title} className="flex gap-4">
                      <span className="font-display text-[1.4rem] leading-none text-[#b9b2a3]">{i + 1}</span>
                      <div>
                        <p className="text-[0.9rem] font-semibold">{s.title}</p>
                        <p className="mt-1 text-[0.82rem] leading-relaxed text-[#5b6172]">{s.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <p className="mt-6 flex gap-2 border-t border-rule pt-5 text-[0.82rem] font-semibold">
                  <Tick className="mt-0.5 h-4 w-4 shrink-0 text-ok" />
                  No payment to send a request.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </>
  );
}
