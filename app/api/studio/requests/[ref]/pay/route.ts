import { db } from "@/lib/supabase-admin";
import { env } from "@/lib/env";
import { initiatePay } from "@/lib/fapshi";
import { json } from "@/lib/http";
import { customerRequest, syncPendingPayments } from "@/lib/studio/server";

/**
 * Starts a Mobile Money payment for the stage the request is at: the deposit after approval,
 * the balance once the skill is finished. The amount always comes from the quotation on the server.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/studio/requests/[ref]/pay">) {
  if (!env.fapshi) return json({ error: "unavailable" }, 503);
  let request = await customerRequest((await ctx.params).ref);
  if (!request) return json({ error: "not_found" }, 404);

  // A payment started earlier may already have gone through.
  await syncPendingPayments(request.id);
  request = (await customerRequest(request.reference)) ?? request;

  let stage: "deposit" | "balance";
  let amount: number | null;
  if (request.status === "awaiting_deposit" && !request.deposit_paid_at) {
    stage = "deposit";
    amount = request.deposit_amount;
  } else if ((request.status === "awaiting_final_payment" || request.status === "preview_ready") && request.deposit_paid_at && !request.balance_paid_at) {
    stage = "balance";
    amount = request.balance_amount;
  } else {
    return json({ error: "state" }, 409);
  }
  if (!amount || amount <= 0) return json({ error: "state" }, 409);

  const supabase = db();
  const { data: payment, error } = await supabase
    .from("studio_payments")
    .insert({ request_id: request.id, stage, amount, method: "fapshi" })
    .select("id")
    .single();
  if (error || !payment) {
    console.error("studio payment insert failed", error);
    return json({ error: "server" }, 500);
  }

  try {
    const origin = new URL(req.url).origin;
    const { link, transId } = await initiatePay({
      amount,
      externalId: payment.id,
      redirectUrl: `${origin}/studio/orders/${request.reference}?paid=1`,
      message: `TechSkillNow Studio ${request.reference} – ${stage === "deposit" ? "deposit" : "balance"}`,
    });
    await supabase.from("studio_payments").update({ trans_id: transId }).eq("id", payment.id);
    return json({ link });
  } catch (e) {
    console.error("Fapshi initiate-pay failed (studio)", e);
    await supabase.from("studio_payments").update({ status: "failed" }).eq("id", payment.id);
    return json({ error: "server" }, 502);
  }
}
