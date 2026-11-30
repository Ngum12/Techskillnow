import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { db } from "@/lib/supabase-admin";
import { env } from "@/lib/env";
import { waLink } from "@/lib/whatsapp";
import { CATEGORY_OPTIONS } from "@/content/studio";
import { PLATFORMS, STATUSES, STATUS_LABEL, day, formatBytes, money } from "@/lib/studio/model";
import { privateLink, syncPendingPayments, type StudioFile, type StudioPayment, type StudioRequest, type StudioUpdate } from "@/lib/studio/server";
import { StatusPill } from "@/components/studio/Status";
import { AdminHeader } from "../../AdminHeader";
import { StudioAdmin } from "./StudioAdmin";

export const dynamic = "force-dynamic";

export default async function StudioRequestAdmin({ params }: PageProps<"/admin/studio/[id]">) {
  const email = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = db();
  await syncPendingPayments(id);
  const { data } = await supabase.from("studio_requests").select("*").eq("id", id).maybeSingle();
  const r = data as StudioRequest | null;
  if (!r) notFound();

  const [{ data: updates }, { data: files }, { data: payments }] = await Promise.all([
    supabase.from("studio_updates").select("*").eq("request_id", id).order("created_at", { ascending: false }),
    supabase.from("studio_files").select("*").eq("request_id", id).order("created_at"),
    supabase.from("studio_payments").select("*").eq("request_id", id).order("created_at", { ascending: false }),
  ]);
  const allFiles = (files ?? []) as StudioFile[];
  const link = privateLink(env.appUrl, r);
  const phone = r.whatsapp.replace(/\D/g, "");
  const waPhone = phone.length === 9 ? `237${phone}` : phone;
  const firstName = r.name.split(" ")[0];

  return (
    <div className="min-h-dvh">
      <AdminHeader active="studio" email={email} />
      <main className="mx-auto max-w-4xl px-5 py-6">
        <Link href="/admin/studio" className="text-sm text-muted underline">
          All requests
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-2xl font-bold">{r.reference}</h1>
          <StatusPill status={r.status} />
        </div>
        <p className="mt-1 text-sm text-muted">
          Received {new Date(r.created_at).toLocaleString("en-GB")} · last change {new Date(r.updated_at).toLocaleString("en-GB")}
        </p>

        <section className="card mt-5 p-4">
          <h2 className="font-bold">Customer</h2>
          <p className="mt-2">
            <span className="font-semibold">{r.name}</span> · {r.email} · {r.whatsapp}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a className="btn btn-secondary min-h-10 px-3 py-1 text-sm" href={waLink(waPhone, `Hello ${firstName}, this is the TechSkillNow team about your AI Skills Studio request ${r.reference}. `)} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
            <a className="btn btn-secondary min-h-10 px-3 py-1 text-sm" href={`mailto:${r.email}?subject=${encodeURIComponent(`Your AI Skills Studio request ${r.reference}`)}`}>
              Email
            </a>
            <a
              className="btn btn-secondary min-h-10 px-3 py-1 text-sm"
              href={waLink(waPhone, `Hello ${firstName}, here is the private link to follow your TechSkillNow request ${r.reference}: ${link}`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Send private link
            </a>
          </div>
          <p className="mt-2 break-all text-xs text-muted">Private link: {link}</p>
        </section>

        <section className="card mt-4 p-4">
          <h2 className="font-bold">Request</h2>
          <p className="mt-2 text-sm text-muted">
            {CATEGORY_OPTIONS.find((c) => c.id === r.category)?.label ?? r.category} · platform: {PLATFORMS.find((p) => p.id === r.platform)?.label ?? r.platform}
          </p>
          <h3 className="mt-3 font-semibold">What it should do</h3>
          <p className="whitespace-pre-line">{r.goal}</p>
          <h3 className="mt-3 font-semibold">Problem</h3>
          <p className="whitespace-pre-line">{r.problem}</p>
          {r.examples && (
            <>
              <h3 className="mt-3 font-semibold">Expected results</h3>
              <p className="whitespace-pre-line">{r.examples}</p>
            </>
          )}
          {allFiles.some((f) => f.kind === "attachment") && (
            <>
              <h3 className="mt-3 font-semibold">Customer files</h3>
              <ul className="mt-1 space-y-1">
                {allFiles
                  .filter((f) => f.kind === "attachment")
                  .map((f) => (
                    <li key={f.id}>
                      <a className="text-primary underline" href={`/api/studio/files/${f.id}`}>
                        {f.name}
                      </a>{" "}
                      <span className="text-sm text-muted">{formatBytes(f.size)}</span>
                    </li>
                  ))}
              </ul>
            </>
          )}
        </section>

        {r.quote_amount && (
          <section className="card mt-4 p-4">
            <h2 className="font-bold">Quotation and payments</h2>
            <p className="mt-2">
              {money(r.quote_amount)} · deposit {money(r.deposit_amount ?? 0)} · balance {money(r.balance_amount ?? 0)}
              {r.delivery_date && ` · delivery ${day(r.delivery_date)}`}
            </p>
            <p className="mt-1 text-sm text-muted">
              Sent {r.quote_sent_at ? day(r.quote_sent_at) : "not yet"} · approved {r.approved_at ? day(r.approved_at) : "not yet"} · deposit {r.deposit_paid_at ? `paid ${day(r.deposit_paid_at)}` : "not paid"} · balance{" "}
              {r.balance_paid_at ? `paid ${day(r.balance_paid_at)}` : "not paid"}
            </p>
            {(payments ?? []).length > 0 && (
              <ul className="mt-3 space-y-1 text-sm">
                {((payments ?? []) as StudioPayment[]).map((p) => (
                  <li key={p.id}>
                    {p.stage} · {money(p.amount)} · {p.method === "fapshi" ? "Mobile Money (Fapshi)" : "confirmed by team"} · <span className="font-semibold">{p.status}</span> ·{" "}
                    {new Date(p.created_at).toLocaleString("en-GB")}
                    {p.note && ` · ${p.note}`}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <StudioAdmin
          id={r.id}
          status={r.status}
          statuses={STATUSES.map((s) => ({ id: s, label: STATUS_LABEL[s] }))}
          initial={{
            feasibility: r.feasibility ?? "",
            scope: r.scope ?? "",
            targetPlatform: r.target_platform ?? "",
            testNotes: r.test_notes ?? "",
            amount: r.quote_amount ? String(r.quote_amount) : "",
            deliveryDate: r.delivery_date ?? "",
          }}
          approved={!!r.approved_at}
          depositPaid={!!r.deposit_paid_at}
          balancePaid={!!r.balance_paid_at}
          released={!!r.released_at}
          files={allFiles.filter((f) => f.kind !== "attachment").map((f) => ({ id: f.id, kind: f.kind, name: f.name, size: formatBytes(f.size) }))}
        />

        <section className="card mt-4 p-4">
          <h2 className="font-bold">History</h2>
          <ol className="mt-3 space-y-3">
            {((updates ?? []) as StudioUpdate[]).map((u) => (
              <li key={u.id} className={`border-l-4 pl-3 ${u.internal ? "border-warn" : "border-primary"}`}>
                <p className="text-xs text-muted">
                  {new Date(u.created_at).toLocaleString("en-GB")} · {u.internal ? "internal note" : "visible to customer"}
                </p>
                <p className="whitespace-pre-line">{u.body}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
}
