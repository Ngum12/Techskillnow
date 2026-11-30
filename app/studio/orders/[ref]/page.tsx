import Link from "next/link";
import { env } from "@/lib/env";
import { waLink } from "@/lib/whatsapp";
import { db } from "@/lib/supabase-admin";
import { CATEGORY_OPTIONS } from "@/content/studio";
import { PLATFORMS, PREVIEW_VISIBLE, STATUS_LABEL, STATUS_NOTE, day, finalReleased, formatBytes, money, requestTitle } from "@/lib/studio/model";
import { customerRequest, privateLink, syncPendingPayments, type StudioFile, type StudioPayment, type StudioUpdate } from "@/lib/studio/server";
import { Arrow, Eyebrow, StudioHeader, Tick, btnLine, wrap } from "@/components/studio/Chrome";
import { StageTrack, StatusPill } from "@/components/studio/Status";
import { ApproveButton, CopyLink, PayButton, PaymentWatcher } from "@/components/studio/OrderActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your request", robots: { index: false } };

function Panel({ title, children, accent = false }: { title: string; children: React.ReactNode; accent?: boolean }) {
  return (
    <section className={`rounded-md border bg-white p-5 sm:p-7 ${accent ? "border-clay/40 shadow-[0_0_0_3px_rgba(160,70,31,0.06)]" : "border-rule"}`}>
      <h2 className="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-clay">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function FileList({ files }: { files: StudioFile[] }) {
  return (
    <ul className="divide-y divide-rule rounded-md border border-rule">
      {files.map((f) => (
        <li key={f.id}>
          <a href={`/api/studio/files/${f.id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-[0.88rem] hover:bg-paper/60">
            <span className="min-w-0 truncate font-medium">{f.name}</span>
            <span className="flex shrink-0 items-center gap-2 text-[0.78rem] text-[#6b7180]">
              {formatBytes(f.size)}
              <span className="font-semibold text-clay">Download</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export default async function RequestPage({ params, searchParams }: PageProps<"/studio/orders/[ref]">) {
  const { ref } = await params;
  const sp = await searchParams;
  let r = await customerRequest(ref);
  const help = waLink(env.whatsappNumber, `Hello TechSkillNow, about my AI Skills Studio request ${ref.toUpperCase()}: `);

  if (!r) {
    return (
      <>
        <StudioHeader active="orders" />
        <main className="bg-paper">
          <div className={`${wrap} min-h-[60vh] py-14`}>
            <Eyebrow>My Orders</Eyebrow>
            <h1 className="font-display mt-4 text-[2rem] leading-tight sm:text-[2.6rem]">We cannot open this request here.</h1>
            <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-[#4a5266]">
              For your privacy, a request opens only with its private link. Open the link you saved when you sent your request, or message us your reference and we will send it again.
            </p>
            <div className="mt-6 flex flex-col gap-3 min-[440px]:flex-row">
              <a href={help} target="_blank" rel="noopener noreferrer" className={btnLine}>
                Contact us on WhatsApp
              </a>
              <Link href="/studio/orders" className={btnLine}>
                My Orders
              </Link>
            </div>
          </div>
        </main>
      </>
    );
  }

  await syncPendingPayments(r.id);
  r = (await customerRequest(r.reference)) ?? r;

  const supabase = db();
  const [{ data: updates }, { data: files }, { data: payments }] = await Promise.all([
    supabase.from("studio_updates").select("*").eq("request_id", r.id).eq("internal", false).order("created_at", { ascending: false }),
    supabase.from("studio_files").select("*").eq("request_id", r.id).order("created_at"),
    supabase.from("studio_payments").select("*").eq("request_id", r.id).order("created_at"),
  ]);
  const allFiles = (files ?? []) as StudioFile[];
  const pays = (payments ?? []) as StudioPayment[];
  const attachments = allFiles.filter((f) => f.kind === "attachment");
  const previews = PREVIEW_VISIBLE.includes(r.status) ? allFiles.filter((f) => f.kind === "preview") : [];
  const finals = finalReleased(r.status, !!r.balance_paid_at) ? allFiles.filter((f) => f.kind === "final") : [];
  const pending = pays.some((p) => p.status === "pending" && p.method === "fapshi");
  const online = !!env.fapshi;

  const isNew = sp.new === "1";
  const link = privateLink(env.appUrl, r);
  const platform = PLATFORMS.find((p) => p.id === r.platform)?.label ?? r.platform;
  const category = CATEGORY_OPTIONS.find((c) => c.id === r.category)?.label ?? r.category;
  const payByWhatsApp = waLink(env.whatsappNumber, `Hello TechSkillNow, I would like to pay for my AI Skills Studio request ${r.reference} by Mobile Money.`);

  const canPayDeposit = r.status === "awaiting_deposit" && !r.deposit_paid_at;
  const canPayBalance = (r.status === "awaiting_final_payment" || r.status === "preview_ready") && !!r.deposit_paid_at && !r.balance_paid_at && !!r.balance_amount;

  return (
    <>
      <StudioHeader active="orders" />
      {pending && sp.paid === "1" && <PaymentWatcher />}
      <main className="bg-paper">
        <div className={`${wrap} pb-16 pt-10 md:pb-24 md:pt-14`}>
          {isNew && (
            <section className="mb-10 rounded-md border border-rule bg-white p-6 sm:p-9">
              <div className="flex items-center gap-2 text-ok">
                <Tick className="h-5 w-5" />
                <p className="text-[0.75rem] font-bold uppercase tracking-[0.16em]">Request received</p>
              </div>
              <h1 className="font-display mt-4 text-[2rem] leading-[1.08] tracking-tight sm:text-[2.6rem]">Thank you, {r.name.split(" ")[0]}. We have your request.</h1>
              <p className="mt-3 text-[0.95rem] text-[#4a5266]">
                Your reference is <span className="font-mono font-semibold text-navy">{r.reference}</span>
              </p>
              <div className="mt-6 grid gap-6 md:grid-cols-2 md:gap-10">
                <div className="text-[0.92rem] leading-relaxed text-[#4a5266]">
                  <p>A member of the TechSkillNow team will personally review your request. If anything is unclear, we will contact you on WhatsApp or by email.</p>
                  <p className="mt-3">You will then receive:</p>
                  <ul className="mt-2 space-y-1.5">
                    {["A feasibility assessment", "The proposed scope", "A quotation", "An estimated delivery date"].map((x) => (
                      <li key={x} className="flex gap-2">
                        <Tick className="mt-1 h-4 w-4 shrink-0 text-clay" />
                        {x}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3">There is nothing to pay now. You decide after reading the quotation.</p>
                </div>
                <div className="rounded-md bg-paper p-5">
                  <p className="text-[0.92rem] font-semibold">Save your private link</p>
                  <p className="mt-1 text-[0.82rem] leading-relaxed text-[#5b6172]">
                    This page is saved on this device. To follow your request on another phone or computer, use this link. Keep it private: anyone with it can see your request.
                  </p>
                  <div className="mt-4">
                    <CopyLink link={link} />
                  </div>
                  <a href={`https://wa.me/?text=${encodeURIComponent(`My TechSkillNow request ${r.reference}: ${link}`)}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-[0.82rem] font-semibold text-clay">
                    Send it to myself on WhatsApp
                    <Arrow />
                  </a>
                </div>
              </div>
              {sp.files === "failed" && (
                <p className="mt-6 rounded-md bg-warn-soft px-4 py-3 text-[0.88rem] text-warn">
                  Some of your files did not upload. Your request was still received. Please send the files to us on WhatsApp with your reference.
                </p>
              )}
            </section>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Link href="/studio/orders" className="text-[0.82rem] font-semibold text-[#5b6172] hover:text-navy">
              My Orders
            </Link>
            <span className="text-[#b9b2a3]">/</span>
            <span className="font-mono text-[0.8rem]">{r.reference}</span>
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <h2 className="font-display max-w-3xl text-[1.8rem] leading-[1.1] tracking-tight sm:text-[2.3rem]">{requestTitle(r.goal)}</h2>
            <StatusPill status={r.status} />
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_20rem] lg:gap-10">
            <div className="space-y-6">
              <section className="rounded-md border border-rule bg-white p-5 sm:p-7">
                <StageTrack status={r.status} />
                <p className="mt-6 text-[1.05rem] font-semibold">{STATUS_LABEL[r.status]}</p>
                <p className="mt-1 text-[0.92rem] leading-relaxed text-[#4a5266]">{STATUS_NOTE[r.status]}</p>
                {pending && <p className="mt-3 text-[0.85rem] font-semibold text-clay">We are checking a Mobile Money payment. This page updates on its own.</p>}
              </section>

              {r.quote_amount && r.deposit_amount && (
                <Panel title="Quotation" accent={r.status === "awaiting_approval"}>
                  {r.feasibility && (
                    <div className="mb-5">
                      <p className="text-[0.85rem] font-semibold">Our assessment</p>
                      <p className="mt-1 whitespace-pre-line text-[0.9rem] leading-relaxed text-[#4a5266]">{r.feasibility}</p>
                    </div>
                  )}
                  <p className="text-[0.85rem] font-semibold">Agreed scope</p>
                  <p className="mt-1 whitespace-pre-line text-[0.9rem] leading-relaxed text-[#4a5266]">{r.scope}</p>
                  <dl className="mt-6 grid gap-x-6 gap-y-4 border-t border-rule pt-5 text-[0.88rem] sm:grid-cols-2">
                    {r.target_platform && (
                      <div>
                        <dt className="text-[#6b7180]">Built and tested for</dt>
                        <dd className="font-semibold">{r.target_platform}</dd>
                      </div>
                    )}
                    {r.delivery_date && (
                      <div>
                        <dt className="text-[#6b7180]">Estimated delivery</dt>
                        <dd className="font-semibold">{day(r.delivery_date)}</dd>
                      </div>
                    )}
                    <div>
                      <dt className="text-[#6b7180]">Total price</dt>
                      <dd className="font-display text-[1.6rem] leading-tight">{money(r.quote_amount)}</dd>
                    </div>
                    <div>
                      <dt className="text-[#6b7180]">Payment</dt>
                      <dd>
                        <span className="flex justify-between gap-3">
                          50% deposit <span className="font-semibold">{money(r.deposit_amount)}</span>
                        </span>
                        <span className="flex justify-between gap-3">
                          50% before delivery <span className="font-semibold">{money(r.balance_amount ?? 0)}</span>
                        </span>
                      </dd>
                    </div>
                  </dl>
                  <ul className="mt-5 space-y-1 text-[0.82rem]">
                    <li className="flex gap-2">
                      <span className={r.deposit_paid_at ? "text-ok" : "text-[#9aa0ad]"}>{r.deposit_paid_at ? "Paid" : "Not paid"}</span>
                      <span className="text-[#6b7180]">Deposit{r.deposit_paid_at && `, ${day(r.deposit_paid_at)}`}</span>
                    </li>
                    <li className="flex gap-2">
                      <span className={r.balance_paid_at ? "text-ok" : "text-[#9aa0ad]"}>{r.balance_paid_at ? "Paid" : "Not paid"}</span>
                      <span className="text-[#6b7180]">Balance{r.balance_paid_at && `, ${day(r.balance_paid_at)}`}</span>
                    </li>
                  </ul>

                  {r.status === "awaiting_approval" && (
                    <div className="mt-6 border-t border-rule pt-6">
                      <p className="mb-4 text-[0.85rem] leading-relaxed text-[#4a5266]">
                        Approving confirms the scope, price and timeline. You then pay the 50% deposit and development begins. Questions first? Ask us.
                      </p>
                      <ApproveButton reference={r.reference} askLink={help} />
                    </div>
                  )}
                  {(canPayDeposit || canPayBalance) && (
                    <div className="mt-6 border-t border-rule pt-6">
                      <p className="mb-4 text-[0.88rem] font-semibold">
                        {canPayDeposit ? `Pay the deposit: ${money(r.deposit_amount)}` : `Pay the balance: ${money(r.balance_amount ?? 0)}`}
                      </p>
                      {online ? (
                        <>
                          <PayButton reference={r.reference} label={canPayDeposit ? "Pay deposit with Mobile Money" : "Pay balance with Mobile Money"} />
                          <p className="mt-3 text-[0.78rem] text-[#6b7180]">MTN Mobile Money or Orange Money. Your payment is confirmed automatically.</p>
                        </>
                      ) : (
                        <a href={payByWhatsApp} target="_blank" rel="noopener noreferrer" className={btnLine}>
                          Arrange payment on WhatsApp
                        </a>
                      )}
                    </div>
                  )}
                </Panel>
              )}

              {(previews.length > 0 || finals.length > 0) && (
                <Panel title={finals.length ? "Your finished skill" : "Preview"} accent>
                  {finals.length > 0 ? (
                    <>
                      <p className="mb-4 text-[0.9rem] leading-relaxed text-[#4a5266]">Download your package and start with the installation guide inside it.</p>
                      <FileList files={finals} />
                    </>
                  ) : (
                    <>
                      <p className="mb-4 text-[0.9rem] leading-relaxed text-[#4a5266]">Take a look and tell us if anything needs changing within the agreed scope.</p>
                      <FileList files={previews} />
                      {!r.balance_paid_at && <p className="mt-3 text-[0.8rem] text-[#6b7180]">The full package is released once the balance is confirmed.</p>}
                    </>
                  )}
                </Panel>
              )}

              <Panel title="Updates from the team">
                {(updates ?? []).length === 0 ? (
                  <p className="text-[0.9rem] text-[#6b7180]">No updates yet.</p>
                ) : (
                  <ol className="relative space-y-6 border-l border-rule pl-5">
                    {((updates ?? []) as StudioUpdate[]).map((u) => (
                      <li key={u.id} className="relative">
                        <span className="absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-navy ring-1 ring-rule" aria-hidden="true" />
                        <p className="text-[0.75rem] text-[#7a7f8c]">{new Date(u.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
                        <p className="mt-1 whitespace-pre-line text-[0.92rem] leading-relaxed">{u.body}</p>
                      </li>
                    ))}
                  </ol>
                )}
                <a href={help} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-1 text-[0.85rem] font-semibold text-clay">
                  Message the team
                  <Arrow />
                </a>
              </Panel>
            </div>

            <aside className="space-y-6">
              <section className="rounded-md border border-rule bg-white p-5 sm:p-6">
                <dl className="space-y-4 text-[0.86rem]">
                  <div>
                    <dt className="text-[#6b7180]">Reference</dt>
                    <dd className="font-mono font-semibold">{r.reference}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6b7180]">Submitted</dt>
                    <dd className="font-semibold">{day(r.created_at)}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6b7180]">Type of skill</dt>
                    <dd className="font-semibold">{category}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6b7180]">Platform you chose</dt>
                    <dd className="font-semibold">{platform}</dd>
                  </div>
                  {r.delivery_date && (
                    <div>
                      <dt className="text-[#6b7180]">Estimated delivery</dt>
                      <dd className="font-semibold">{day(r.delivery_date)}</dd>
                    </div>
                  )}
                </dl>
              </section>
              <details className="group rounded-md border border-rule bg-white p-5 sm:p-6">
                <summary className="flex cursor-pointer list-none items-center justify-between text-[0.9rem] font-semibold">
                  Your request
                  <span className="text-clay transition-transform group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </summary>
                <div className="mt-4 space-y-4 text-[0.86rem] leading-relaxed text-[#4a5266]">
                  <div>
                    <p className="font-semibold text-navy">What it should do</p>
                    <p className="mt-1 whitespace-pre-line">{r.goal}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-navy">The problem</p>
                    <p className="mt-1 whitespace-pre-line">{r.problem}</p>
                  </div>
                  {r.examples && (
                    <div>
                      <p className="font-semibold text-navy">Expected results</p>
                      <p className="mt-1 whitespace-pre-line">{r.examples}</p>
                    </div>
                  )}
                  {attachments.length > 0 && (
                    <div>
                      <p className="mb-2 font-semibold text-navy">Your files</p>
                      <FileList files={attachments} />
                    </div>
                  )}
                </div>
              </details>
              {!isNew && (
                <section className="rounded-md border border-rule bg-white p-5 sm:p-6">
                  <p className="text-[0.9rem] font-semibold">Private link</p>
                  <p className="mt-1 text-[0.8rem] leading-relaxed text-[#6b7180]">Open this request on another device. Keep it private.</p>
                  <div className="mt-3">
                    <CopyLink link={link} />
                  </div>
                </section>
              )}
            </aside>
          </div>
        </div>
      </main>
    </>
  );
}
