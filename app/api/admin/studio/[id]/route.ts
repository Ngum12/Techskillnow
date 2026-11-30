import { getAdmin } from "@/lib/admin-auth";
import { db } from "@/lib/supabase-admin";
import { json, readJson } from "@/lib/http";
import { MAX_TEAM_FILE_BYTES, STATUS_LABEL, blockedReason, isStatus, safeFileName, splitQuote } from "@/lib/studio/model";
import { BUCKET, addUpdate, filePath, storedSize, type StudioRequest } from "@/lib/studio/server";

type Body = {
  action: string;
  feasibility: string;
  scope: string;
  targetPlatform: string;
  testNotes: string;
  amount: number;
  deliveryDate: string;
  status: string;
  message: string;
  internal: boolean;
  stage: string;
  note: string;
  kind: string;
  name: string;
  size: number;
  path: string;
  fileId: string;
};

const text = (v: unknown, max = 6000) => String(v ?? "").trim().slice(0, max);

/** Every change the team makes to a studio request. Payment and delivery rules are enforced here, not in the page. */
export async function POST(req: Request, ctx: RouteContext<"/api/admin/studio/[id]">) {
  if (!(await getAdmin())) return json({ error: "unauthorized" }, 401);
  const id = (await ctx.params).id;
  if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: "not_found" }, 404);
  const supabase = db();
  const { data } = await supabase.from("studio_requests").select("*").eq("id", id).maybeSingle();
  const r = data as StudioRequest | null;
  if (!r) return json({ error: "not_found" }, 404);

  const b = await readJson<Body>(req);
  const now = new Date().toISOString();
  const update = (fields: Partial<StudioRequest>) => supabase.from("studio_requests").update({ ...fields, updated_at: now }).eq("id", id);

  async function hasFinal() {
    const { count } = await supabase.from("studio_files").select("id", { count: "exact", head: true }).eq("request_id", id).eq("kind", "final");
    return (count ?? 0) > 0;
  }

  switch (b.action) {
    case "assessment": {
      const { error } = await update({
        feasibility: text(b.feasibility) || null,
        scope: text(b.scope) || null,
        target_platform: text(b.targetPlatform, 200) || null,
        test_notes: text(b.testNotes) || null,
        ...(r.status === "submitted" ? { status: "under_review" as const } : {}),
      });
      return error ? json({ error: "server" }, 500) : json({ ok: true });
    }

    case "quote": {
      if (r.deposit_paid_at) return json({ error: "The deposit is already paid; the quotation can no longer change." }, 409);
      const amount = Math.round(Number(b.amount));
      const scope = text(b.scope);
      const delivery = text(b.deliveryDate, 10);
      if (!Number.isFinite(amount) || amount < 100) return json({ error: "Enter a price of at least 100 FCFA." }, 400);
      if (scope.length < 10) return json({ error: "Describe the scope the customer is approving." }, 400);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(delivery)) return json({ error: "Set an estimated delivery date." }, 400);
      const { deposit, balance } = splitQuote(amount);
      const { error } = await update({
        feasibility: text(b.feasibility) || r.feasibility,
        scope,
        target_platform: text(b.targetPlatform, 200) || r.target_platform,
        quote_amount: amount,
        deposit_amount: deposit,
        balance_amount: balance,
        delivery_date: delivery,
        quote_sent_at: now,
        approved_at: null,
        status: "awaiting_approval",
      });
      if (error) return json({ error: "server" }, 500);
      await addUpdate(id, text(b.message, 4000) || "Your quotation is ready. Please read the scope, price and delivery date, then approve it or ask us a question.");
      return json({ ok: true });
    }

    case "status": {
      if (!isStatus(b.status)) return json({ error: "bad_request" }, 400);
      const blocked = blockedReason(b.status, {
        quoted: !!r.quote_amount,
        depositPaid: !!r.deposit_paid_at,
        balancePaid: !!r.balance_paid_at,
        hasFinal: await hasFinal(),
      });
      if (blocked) return json({ error: blocked }, 409);
      const { error } = await update({
        status: b.status,
        ...(b.status === "delivered" && !r.released_at ? { released_at: now } : {}),
      });
      if (error) return json({ error: "server" }, 500);
      await addUpdate(id, text(b.message, 4000) || `Status updated: ${STATUS_LABEL[b.status]}.`);
      return json({ ok: true });
    }

    case "message": {
      const body = text(b.message, 4000);
      if (!body) return json({ error: "Write a message first." }, 400);
      await addUpdate(id, body, !!b.internal);
      return json({ ok: true });
    }

    case "confirm_payment": {
      // For Mobile Money sent directly to the team. Recorded as a manual payment, with the reference the team checked.
      const stage = b.stage === "balance" ? "balance" : b.stage === "deposit" ? "deposit" : null;
      const note = text(b.note, 300);
      if (!stage) return json({ error: "bad_request" }, 400);
      if (note.length < 3) return json({ error: "Enter the transaction reference you checked." }, 400);
      const amount = stage === "deposit" ? r.deposit_amount : r.balance_amount;
      if (!r.quote_amount || !r.approved_at || !amount) return json({ error: "The customer has not approved a quotation yet." }, 409);
      if (stage === "deposit" && r.deposit_paid_at) return json({ error: "The deposit is already confirmed." }, 409);
      if (stage === "balance" && !r.deposit_paid_at) return json({ error: "Confirm the deposit first." }, 409);
      if (stage === "balance" && r.balance_paid_at) return json({ error: "The balance is already confirmed." }, 409);
      const { data: pay, error } = await supabase.from("studio_payments").insert({ request_id: id, stage, amount, method: "manual", note }).select("id").single();
      if (error || !pay) return json({ error: "server" }, 500);
      const { error: rpcError } = await supabase.rpc("mark_studio_payment_paid", { p_payment: pay.id });
      if (rpcError) return json({ error: "server" }, 500);
      await addUpdate(id, stage === "deposit" ? "Deposit received. Your project is confirmed and scheduled." : "Final payment received. Thank you.");
      return json({ ok: true });
    }

    case "release": {
      if (!r.balance_paid_at || !r.deposit_paid_at) return json({ error: "The full payment has not been confirmed." }, 409);
      if (!(await hasFinal())) return json({ error: "Upload the final skill package first." }, 409);
      const { error } = await update({ status: "delivered", released_at: now });
      if (error) return json({ error: "server" }, 500);
      await addUpdate(id, text(b.message, 4000) || "Your finished skill is ready. Download the package below and follow the installation guide inside it.");
      return json({ ok: true });
    }

    case "file_sign": {
      if (b.kind !== "preview" && b.kind !== "final") return json({ error: "bad_request" }, 400);
      const size = Number(b.size);
      if (!(size > 0 && size <= MAX_TEAM_FILE_BYTES)) return json({ error: "Files can be up to 50 MB." }, 400);
      const path = filePath(id, b.kind, safeFileName(String(b.name ?? "")));
      const { data: signed, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
      if (error || !signed) {
        console.error("studio admin sign failed", error);
        return json({ error: "Storage is not set up. Run the latest Supabase migration." }, 500);
      }
      return json({ url: signed.signedUrl, path });
    }

    case "file_confirm": {
      const path = String(b.path ?? "");
      const kind = path.split("/")[1];
      if (!path.startsWith(`${id}/`) || (kind !== "preview" && kind !== "final")) return json({ error: "bad_request" }, 400);
      const size = await storedSize(path);
      if (size === null) return json({ error: "The upload did not arrive. Try again." }, 400);
      const name = text(b.name, 200) || path.split("/").pop()!;
      const { error } = await supabase.from("studio_files").upsert({ request_id: id, kind, path, name, size }, { onConflict: "path" });
      return error ? json({ error: "server" }, 500) : json({ ok: true });
    }

    case "file_delete": {
      const { data: file } = await supabase.from("studio_files").select("id, path").eq("id", String(b.fileId ?? "")).eq("request_id", id).maybeSingle();
      if (!file) return json({ error: "not_found" }, 404);
      await supabase.storage.from(BUCKET).remove([file.path]);
      const { error } = await supabase.from("studio_files").delete().eq("id", file.id);
      return error ? json({ error: "server" }, 500) : json({ ok: true });
    }
  }
  return json({ error: "bad_request" }, 400);
}
