"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { splitQuote, money, type Status } from "@/lib/studio/model";

type Initial = { feasibility: string; scope: string; targetPlatform: string; testNotes: string; amount: string; deliveryDate: string };
type TeamFile = { id: string; kind: string; name: string; size: string };

const area = "input min-h-28";

/** The team's working panel for one request. Every rule is checked again by the API. */
export function StudioAdmin(props: {
  id: string;
  status: Status;
  statuses: { id: Status; label: string }[];
  initial: Initial;
  approved: boolean;
  depositPaid: boolean;
  balancePaid: boolean;
  released: boolean;
  files: TeamFile[];
}) {
  const router = useRouter();
  const [form, setForm] = useState(props.initial);
  const [quoteMessage, setQuoteMessage] = useState("");
  const [status, setStatus] = useState<Status>(props.status);
  const [statusMessage, setStatusMessage] = useState("");
  const [message, setMessage] = useState("");
  const [payNote, setPayNote] = useState("");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const set = (k: keyof Initial) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  async function act(action: string, payload: Record<string, unknown> = {}, done = "Saved.") {
    setBusy(action);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/studio/${props.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...payload }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ ok: false, text: typeof body.error === "string" && body.error.length > 12 ? body.error : "That did not work. Please try again." });
        return false;
      }
      setNotice({ ok: true, text: done });
      router.refresh();
      return true;
    } finally {
      setBusy("");
    }
  }

  async function upload(kind: "preview" | "final", list: FileList | null) {
    if (!list?.length) return;
    setBusy(`upload-${kind}`);
    setNotice(null);
    try {
      for (const file of Array.from(list)) {
        const sign = await fetch(`/api/admin/studio/${props.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "file_sign", kind, name: file.name, size: file.size }),
        });
        const s = await sign.json().catch(() => ({}));
        if (!sign.ok) throw new Error(s.error ?? "Upload refused.");
        const put = await fetch(s.url, { method: "PUT", headers: { "Content-Type": file.type || "application/octet-stream", "x-upsert": "false" }, body: file });
        if (!put.ok) throw new Error(`Upload of ${file.name} failed.`);
        const done = await fetch(`/api/admin/studio/${props.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "file_confirm", path: s.path, name: file.name }),
        });
        if (!done.ok) throw new Error(`Could not record ${file.name}.`);
      }
      setNotice({ ok: true, text: "Uploaded." });
      router.refresh();
    } catch (e) {
      setNotice({ ok: false, text: e instanceof Error ? e.message : "Upload failed." });
    } finally {
      setBusy("");
    }
  }

  const amount = Number(form.amount);
  const split = amount >= 100 ? splitQuote(Math.round(amount)) : null;
  const finals = props.files.filter((f) => f.kind === "final");
  const previews = props.files.filter((f) => f.kind === "preview");

  return (
    <div className="mt-4 space-y-4">
      {notice && (
        <p role="status" className={`sticky top-2 z-10 rounded-lg p-3 font-semibold ${notice.ok ? "bg-ok-soft text-ok" : "bg-err-soft text-err"}`}>
          {notice.text}
        </p>
      )}

      <section className="card p-4">
        <h2 className="font-bold">1. Assessment and quotation</h2>
        <p className="mt-1 text-sm text-muted">Saving notes moves a new request to &ldquo;Under review&rdquo;. Sending the quotation shows it to the customer for approval.</p>
        <label className="label mt-4" htmlFor="feasibility">
          Feasibility assessment <span className="font-normal text-muted">(shown with the quotation)</span>
        </label>
        <textarea id="feasibility" className={area} value={form.feasibility} onChange={set("feasibility")} />
        <label className="label mt-3" htmlFor="scope">
          Scope: exactly what is included
        </label>
        <textarea id="scope" className={area} value={form.scope} onChange={set("scope")} placeholder={"One item per line, e.g.\nReads the four branch spreadsheets\nInstallation guide and test notes"} />
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="platform">
              Built for (platform)
            </label>
            <input id="platform" className="input" value={form.targetPlatform} onChange={set("targetPlatform")} placeholder="e.g. Claude" />
          </div>
          <div>
            <label className="label" htmlFor="amount">
              Total price (FCFA)
            </label>
            <input id="amount" className="input" inputMode="numeric" value={form.amount} onChange={set("amount")} />
          </div>
          <div>
            <label className="label" htmlFor="delivery">
              Estimated delivery
            </label>
            <input id="delivery" type="date" className="input" value={form.deliveryDate} onChange={set("deliveryDate")} />
          </div>
        </div>
        {split && (
          <p className="mt-2 text-sm text-muted">
            Deposit {money(split.deposit)} · balance {money(split.balance)}
          </p>
        )}
        <label className="label mt-3" htmlFor="testNotes">
          Testing notes <span className="font-normal text-muted">(internal)</span>
        </label>
        <textarea id="testNotes" className={area} value={form.testNotes} onChange={set("testNotes")} placeholder="What was tested, against which requirement, and the result." />
        <label className="label mt-3" htmlFor="quoteMessage">
          Message with the quotation <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea id="quoteMessage" className="input min-h-20" value={quoteMessage} onChange={(e) => setQuoteMessage(e.target.value)} />
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn btn-secondary" disabled={!!busy} onClick={() => act("assessment", form, "Notes saved.")}>
            Save notes
          </button>
          <button
            className="btn btn-primary"
            disabled={!!busy || props.depositPaid}
            onClick={() => act("quote", { ...form, message: quoteMessage }, "Quotation sent. The customer can now approve it.")}
          >
            {props.status === "awaiting_approval" ? "Resend quotation" : "Send quotation"}
          </button>
        </div>
        {props.depositPaid && <p className="mt-2 text-sm text-muted">The deposit is paid, so the quotation is locked.</p>}
      </section>

      <section className="card p-4">
        <h2 className="font-bold">2. Payments</h2>
        {!props.approved && <p className="mt-2 text-muted">Waiting for the customer to approve a quotation.</p>}
        {props.approved && (!props.depositPaid || !props.balancePaid) && (
          <>
            <p className="mt-2 text-sm text-muted">
              Online Mobile Money payments are confirmed automatically. If the customer paid you directly, check the transaction in your Mobile Money account first, then record it here.
            </p>
            <label className="label mt-3" htmlFor="payNote">
              Transaction reference you checked
            </label>
            <input id="payNote" className="input" value={payNote} onChange={(e) => setPayNote(e.target.value)} placeholder="e.g. MoMo ID 123456789" />
            <div className="mt-3 flex flex-wrap gap-2">
              {!props.depositPaid && (
                <button className="btn btn-primary" disabled={!!busy} onClick={async () => (await act("confirm_payment", { stage: "deposit", note: payNote }, "Deposit confirmed.")) && setPayNote("")}>
                  Confirm deposit received
                </button>
              )}
              {props.depositPaid && !props.balancePaid && (
                <button className="btn btn-primary" disabled={!!busy} onClick={async () => (await act("confirm_payment", { stage: "balance", note: payNote }, "Balance confirmed.")) && setPayNote("")}>
                  Confirm balance received
                </button>
              )}
            </div>
          </>
        )}
        {props.depositPaid && props.balancePaid && <p className="mt-2 font-semibold text-ok">Fully paid.</p>}
      </section>

      <section className="card p-4">
        <h2 className="font-bold">3. Status</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value as Status)} aria-label="Status">
            {props.statuses.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <button className="btn btn-primary" disabled={!!busy || status === props.status} onClick={() => act("status", { status, message: statusMessage }, "Status updated.")}>
            Update status
          </button>
        </div>
        <label className="label mt-3" htmlFor="statusMessage">
          Message to the customer <span className="font-normal text-muted">(optional; a short default is used otherwise)</span>
        </label>
        <textarea id="statusMessage" className="input min-h-20" value={statusMessage} onChange={(e) => setStatusMessage(e.target.value)} />
        <p className="mt-2 text-sm text-muted">Development statuses need a confirmed deposit. Delivered and Completed need the full payment and a final package.</p>
      </section>

      <section className="card p-4">
        <h2 className="font-bold">4. Files and delivery</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {(["preview", "final"] as const).map((kind) => (
            <div key={kind}>
              <p className="font-semibold">{kind === "preview" ? "Preview files" : "Final skill package"}</p>
              <p className="text-sm text-muted">
                {kind === "preview" ? "Visible to the customer from “Preview ready”." : "Released only after the balance is confirmed. Usually a .zip with the skill folder and INSTALL guide."}
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                {(kind === "preview" ? previews : finals).map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-2">
                    <a className="min-w-0 truncate text-primary underline" href={`/api/studio/files/${f.id}`}>
                      {f.name}
                    </a>
                    <span className="flex shrink-0 items-center gap-2 text-muted">
                      {f.size}
                      <button className="min-h-9 text-err underline" disabled={!!busy} onClick={() => confirm(`Delete ${f.name}?`) && act("file_delete", { fileId: f.id }, "File deleted.")}>
                        Delete
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
              <label className="btn btn-secondary mt-2 min-h-10 cursor-pointer px-3 py-1 text-sm">
                {busy === `upload-${kind}` ? "Uploading…" : "Upload"}
                <input type="file" multiple className="sr-only" disabled={!!busy} onChange={(e) => upload(kind, e.target.files)} />
              </label>
            </div>
          ))}
        </div>
        <div className="mt-5 border-t border-line pt-4">
          {props.released ? (
            <p className="font-semibold text-ok">The final package has been released to the customer.</p>
          ) : (
            <>
              <button className="btn btn-primary" disabled={!!busy || !props.balancePaid || finals.length === 0} onClick={() => act("release", {}, "Released. The customer can now download the package.")}>
                Release final download
              </button>
              <p className="mt-2 text-sm text-muted">
                {!props.balancePaid ? "Available once the balance is confirmed." : finals.length === 0 ? "Upload the final package first." : "The customer will see the download straight away."}
              </p>
            </>
          )}
        </div>
      </section>

      <section className="card p-4">
        <h2 className="font-bold">5. Message or note</h2>
        <textarea className="input mt-3 min-h-24" value={message} onChange={(e) => setMessage(e.target.value)} aria-label="Message" placeholder="Question, progress update or internal note" />
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn btn-primary" disabled={!!busy || !message.trim()} onClick={async () => (await act("message", { message }, "Sent to the customer's page.")) && setMessage("")}>
            Post to customer
          </button>
          <button className="btn btn-secondary" disabled={!!busy || !message.trim()} onClick={async () => (await act("message", { message, internal: true }, "Internal note saved.")) && setMessage("")}>
            Save internal note
          </button>
        </div>
        <p className="mt-2 text-sm text-muted">Customers see updates on their request page. For anything urgent, also message them on WhatsApp.</p>
      </section>
    </div>
  );
}
