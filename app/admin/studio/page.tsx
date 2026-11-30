import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { db } from "@/lib/supabase-admin";
import { STATUSES, STATUS_LABEL, isStatus, day, requestTitle, money } from "@/lib/studio/model";
import type { StudioRequest } from "@/lib/studio/server";
import { StatusPill } from "@/components/studio/Status";
import { AdminHeader } from "../AdminHeader";

export const dynamic = "force-dynamic";

const OPEN = STATUSES.filter((s) => s !== "completed" && s !== "declined");

/** AI Skills Studio requests: new ones first, then everything still open. */
export default async function StudioAdminPage({ searchParams }: PageProps<"/admin/studio">) {
  const email = await requireAdmin();
  const { status } = await searchParams;
  const filter = typeof status === "string" && (status === "all" || isStatus(status)) ? status : "open";

  let query = db()
    .from("studio_requests")
    .select("id, reference, name, whatsapp, category, goal, status, quote_amount, delivery_date, created_at, updated_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (filter === "open") query = query.in("status", OPEN);
  else if (filter !== "all") query = query.eq("status", filter);
  const { data, error } = await query;
  const rows = (data ?? []) as StudioRequest[];

  const { data: counts } = await db().from("studio_requests").select("status").in("status", ["submitted", "awaiting_deposit", "awaiting_final_payment"]);
  const n = (s: string) => (counts ?? []).filter((c) => c.status === s).length;

  const chip = (value: string, label: string) => (
    <Link
      key={value}
      href={`/admin/studio?status=${value}`}
      className={`shrink-0 rounded-full border px-3 py-1 text-sm ${filter === value ? "border-primary bg-primary text-white" : "border-line bg-surface text-muted"}`}
    >
      {label}
    </Link>
  );

  return (
    <div className="min-h-dvh">
      <AdminHeader active="studio" email={email} />
      <main className="mx-auto max-w-4xl px-5 py-6">
        <h1 className="text-xl font-bold">AI Skills Studio requests</h1>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {[
            ["New", n("submitted"), "submitted"],
            ["Awaiting deposit", n("awaiting_deposit"), "awaiting_deposit"],
            ["Awaiting balance", n("awaiting_final_payment"), "awaiting_final_payment"],
          ].map(([label, count, s]) => (
            <Link key={s} href={`/admin/studio?status=${s}`} className="card p-3">
              <p className="text-2xl font-bold">{count}</p>
              <p className="text-sm text-muted">{label}</p>
            </Link>
          ))}
        </div>

        <nav className="mt-5 flex gap-2 overflow-x-auto pb-1" aria-label="Filter">
          {chip("open", "Open")}
          {chip("all", "All")}
          {STATUSES.map((s) => chip(s, STATUS_LABEL[s]))}
        </nav>

        {error && <p className="mt-4 text-err">Could not load requests. Has the studio migration been run?</p>}
        {!error && rows.length === 0 && <p className="mt-6 text-muted">No requests here.</p>}

        <ul className="mt-4 flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/studio/${r.id}`} className="card block p-4 hover:border-primary">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-mono font-bold">{r.reference}</span>
                  <StatusPill status={r.status} />
                  {r.quote_amount && <span className="text-sm text-muted">{money(r.quote_amount)}</span>}
                </div>
                <p className="mt-2 font-semibold">{requestTitle(r.goal)}</p>
                <p className="text-sm text-muted">
                  {r.name} · {r.whatsapp} · {r.category} · received {day(r.created_at)}
                  {r.delivery_date && ` · due ${day(r.delivery_date)}`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
