import { db } from "@/lib/supabase-admin";
import { json } from "@/lib/http";
import { addUpdate, customerRequest } from "@/lib/studio/server";

/** The customer approves the quotation the team sent. Development still waits for the deposit. */
export async function POST(_req: Request, ctx: RouteContext<"/api/studio/requests/[ref]/approve">) {
  const request = await customerRequest((await ctx.params).ref);
  if (!request) return json({ error: "not_found" }, 404);
  if (request.status !== "awaiting_approval" || !request.quote_amount) return json({ error: "state" }, 409);

  const now = new Date().toISOString();
  const { data, error } = await db()
    .from("studio_requests")
    .update({ status: "awaiting_deposit", approved_at: now, updated_at: now })
    .eq("id", request.id)
    .eq("status", "awaiting_approval")
    .select("id");
  if (error) return json({ error: "server" }, 500);
  if (data?.length) await addUpdate(request.id, "You approved the quotation. Development starts once the 50% deposit is confirmed.");
  return json({ ok: true });
}
