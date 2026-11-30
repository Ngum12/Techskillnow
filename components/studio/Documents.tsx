import { Tick } from "./Chrome";

/**
 * Pictures of the real working documents of a studio project: the customer's brief with the team's notes,
 * the quotation, and the delivered skill package. Built in HTML so they stay sharp and light on data.
 */

const paper = "rounded-[3px] bg-white shadow-[0_1px_0_rgba(20,28,51,0.04),0_18px_40px_-18px_rgba(20,28,51,0.28)] ring-1 ring-[#e7e0d1]";
const mono = "font-mono text-[0.62rem] tracking-wide";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-[#efe9dc] pt-2.5">
      <p className="text-[0.58rem] font-bold uppercase tracking-[0.14em] text-[#8a8f9c]">{label}</p>
      <p className="mt-1 text-[0.78rem] leading-snug text-navy">{children}</p>
    </div>
  );
}

/** The customer's request, as the team reads it, with a reviewer's margin notes. */
export function BriefSheet({ className = "" }: { className?: string }) {
  return (
    <div className={`${paper} p-5 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <p className={`${mono} text-[#8a8f9c]`}>REQUEST SK-4QH7-M2PA</p>
        <span className="rounded-sm bg-paper px-2 py-0.5 text-[0.58rem] font-bold uppercase tracking-[0.12em] text-navy">Under review</span>
      </div>
      <p className="font-display mt-3 text-[1.2rem] leading-tight">Monthly sales report assistant</p>
      <div className="mt-4 space-y-3">
        <Field label="What should it do?">
          Prepare our monthly sales report from the spreadsheets our{" "}
          <span className="bg-[linear-gradient(transparent_62%,#f3d9c9_62%)]">four branches</span> send in.
        </Field>
        <Field label="The problem today">Two days every month copying figures and fixing formats by hand.</Field>
        <Field label="Platform">I&apos;m not sure, please advise me</Field>
      </div>
    </div>
  );
}

function MarginNote({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`font-display text-[0.95rem] italic leading-snug text-clay ${className}`}>{children}</p>;
}

/** The quotation the customer approves before any payment. */
export function QuoteSheet({ className = "" }: { className?: string }) {
  return (
    <div className={`${paper} p-5 ${className}`}>
      <div className="flex items-center justify-between">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-clay">Quotation</p>
        <p className={`${mono} text-[#8a8f9c]`}>FOR YOUR APPROVAL</p>
      </div>
      <p className="mt-3 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-[#8a8f9c]">Agreed scope</p>
      <ul className="mt-2 space-y-1.5 text-[0.76rem] leading-snug">
        {["Reads the four branch spreadsheets", "Checks totals and flags missing figures", "Writes the report in your template", "Installation guide and test notes"].map((x) => (
          <li key={x} className="flex gap-2">
            <Tick className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" />
            {x}
          </li>
        ))}
      </ul>
      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#efe9dc] pt-3 text-[0.72rem]">
        <div>
          <p className="text-[#8a8f9c]">Built for</p>
          <p className="font-semibold">Recommended platform</p>
        </div>
        <div>
          <p className="text-[#8a8f9c]">Delivery</p>
          <p className="font-semibold">4 days after deposit</p>
        </div>
      </div>
      <div className="mt-4">
        <div className="flex h-2 overflow-hidden rounded-full bg-paper-deep">
          <span className="w-1/2 bg-navy" />
          <span className="w-1/2 bg-[#c9c0ae]" />
        </div>
        <div className="mt-1.5 flex justify-between text-[0.62rem] text-[#6b7180]">
          <span>50% to start</span>
          <span>50% before delivery</span>
        </div>
      </div>
    </div>
  );
}

const TREE: [number, string, string?][] = [
  [0, "monthly-report-skill/"],
  [1, "SKILL.md", "instructions"],
  [1, "templates/", "your report layout"],
  [1, "scripts/check_totals.py"],
  [1, "examples/"],
  [1, "INSTALL.md", "step by step"],
  [1, "TESTING.md", "what we tested"],
];

/** The finished package: a real folder of files, not a PDF about one. */
export function PackageCard({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-[3px] bg-navy p-5 text-[#d6dbea] shadow-[0_24px_48px_-20px_rgba(20,28,51,0.55)] ${className}`}>
      <div className="flex items-center justify-between">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-[#e3b79f]">Delivered package</p>
        <span className="flex gap-1" aria-hidden="true">
          <i className="h-2 w-2 rounded-full bg-white/15" />
          <i className="h-2 w-2 rounded-full bg-white/15" />
          <i className="h-2 w-2 rounded-full bg-white/15" />
        </span>
      </div>
      <ul className="mt-3 space-y-1 font-mono text-[0.7rem]">
        {TREE.map(([depth, name, note]) => (
          <li key={name} className="flex items-baseline gap-2" style={{ paddingLeft: depth * 16 }}>
            <span className={name.endsWith("/") ? "text-white" : ""}>{name}</span>
            {note && <span className="truncate text-[0.62rem] text-[#8b93ad]">{note}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Hero picture: the brief, the team's note, the quotation and the package, overlapping like papers on a desk. */
export function HeroDesk() {
  return (
    <figure className="relative">
      {/* Phone: a simple stack */}
      <div className="grid gap-4 md:hidden">
        <BriefSheet />
        <PackageCard />
      </div>

      {/* Tablet and desktop: an arranged desk */}
      <div className="relative hidden h-[710px] md:block">
        <div className="absolute inset-x-6 bottom-6 top-12 rounded-[6px] bg-paper-deep" aria-hidden="true" />
        <BriefSheet className="absolute left-0 top-0 w-[53%] -rotate-[1.2deg]" />
        <QuoteSheet className="absolute right-0 top-[44px] w-[47%] rotate-[1.2deg]" />
        <PackageCard className="absolute bottom-2 left-[5%] w-[47%] -rotate-[0.6deg]" />
        <div className="absolute bottom-16 right-[2%] w-[37%]">
          <svg viewBox="0 0 60 30" className="h-7 w-14 text-clay" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
            <path d="M4 26c10-2 20-9 26-20m0 0-7 2m7-2 1 7" />
          </svg>
          <MarginNote>Confirm the head office template before we start. Test with March figures.</MarginNote>
        </div>
      </div>
      <figcaption className="mt-4 text-[0.72rem] text-[#7a7f8c] md:mt-3">An example project, from request to delivery. Names and details are illustrative.</figcaption>
    </figure>
  );
}

/** A page from a notebook: someone's idea for a skill that does not exist yet. */
export function IdeaNote() {
  return (
    <div
      className="relative rounded-[3px] bg-[#fdfbf5] p-6 pl-12 text-navy shadow-[0_24px_48px_-24px_rgba(0,0,0,0.6)] sm:p-8 sm:pl-16"
      style={{ backgroundImage: "repeating-linear-gradient(transparent, transparent 31px, #e4ddcd 31px, #e4ddcd 32px)", backgroundPositionY: "18px" }}
    >
      <span className="absolute bottom-0 left-8 top-0 w-px bg-[#e7b8a3] sm:left-11" aria-hidden="true" />
      <p className="font-display text-[1.15rem] italic leading-[32px] sm:text-[1.25rem]">
        Every Friday I go through all the WhatsApp orders from the week, write them into my book, and work out what to restock.
      </p>
      <p className="font-display mt-0 text-[1.15rem] italic leading-[32px] text-clay sm:text-[1.25rem]">Could something do the counting for me?</p>
      <p className="mt-6 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[#8a8f9c]">An idea like this is enough to start</p>
    </div>
  );
}
