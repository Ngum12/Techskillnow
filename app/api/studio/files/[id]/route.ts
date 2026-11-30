import { db } from "@/lib/supabase-admin";
import { getAdmin } from "@/lib/admin-auth";
import { json } from "@/lib/http";
import { PREVIEW_VISIBLE, finalReleased } from "@/lib/studio/model";
import { BUCKET, customerRequest, type StudioFile, type StudioRequest } from "@/lib/studio/server";

/**
 * Downloads a studio file through a short-lived signed link.
 * The team can open any file; a customer only their own, and the final package only once it is paid for and released.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/studio/files/[id]">) {
  const id = (await ctx.params).id;
  if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: "not_found" }, 404);
  const supabase = db();
  const { data } = await supabase.from("studio_files").select("*, studio_requests(reference, status, balance_paid_at)").eq("id", id).maybeSingle();
  const file = data as (StudioFile & { studio_requests: Pick<StudioRequest, "reference" | "status" | "balance_paid_at"> | null }) | null;
  if (!file?.studio_requests) return json({ error: "not_found" }, 404);

  if (!(await getAdmin())) {
    const owner = await customerRequest(file.studio_requests.reference);
    if (!owner || owner.id !== file.request_id) return json({ error: "not_found" }, 404);
    const allowed =
      file.kind === "attachment" ||
      (file.kind === "preview" && PREVIEW_VISIBLE.includes(owner.status)) ||
      (file.kind === "final" && finalReleased(owner.status, !!owner.balance_paid_at));
    if (!allowed) return json({ error: "not_found" }, 404);
  }

  const { data: signed, error } = await supabase.storage.from(BUCKET).createSignedUrl(file.path, 60, { download: file.name });
  if (error || !signed) return json({ error: "server" }, 500);
  return Response.redirect(signed.signedUrl, 302);
}
