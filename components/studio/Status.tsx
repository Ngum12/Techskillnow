import { STAGES, STATUS_LABEL, stageOf, type Status } from "@/lib/studio/model";

const tone: Partial<Record<Status, string>> = {
  awaiting_approval: "bg-clay-soft text-clay",
  awaiting_deposit: "bg-clay-soft text-clay",
  awaiting_final_payment: "bg-clay-soft text-clay",
  preview_ready: "bg-clay-soft text-clay",
  delivered: "bg-ok-soft text-ok",
  completed: "bg-ok-soft text-ok",
  declined: "bg-[#eceef2] text-[#4a5266]",
};

export function StatusPill({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[0.68rem] font-bold uppercase tracking-[0.1em] ${tone[status] ?? "bg-paper-deep text-navy"}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

/** The six stages of a request, with the current one marked. */
export function StageTrack({ status }: { status: Status }) {
  const current = stageOf(status);
  const ended = status === "declined";
  return (
    <ol className="grid grid-cols-6 gap-1.5" aria-label="Progress">
      {STAGES.map((s, i) => {
        const done = !ended && (i < current || status === "completed");
        const now = i === current && status !== "completed";
        return (
          <li key={s} aria-current={now ? "step" : undefined}>
            <span className={`block h-1.5 rounded-full ${done ? "bg-navy" : now ? (ended ? "bg-[#9aa0ad]" : "bg-clay") : "bg-paper-deep"}`} />
            <span className={`mt-2 hidden text-[0.7rem] leading-tight sm:block ${now ? "font-semibold text-navy" : "text-[#7a7f8c]"}`}>{s}</span>
          </li>
        );
      })}
    </ol>
  );
}
