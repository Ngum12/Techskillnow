import { db } from "@/lib/supabase-admin";
import { json, readJson } from "@/lib/http";
import { MAX_ATTACHMENTS, allowedAttachment, safeFileName } from "@/lib/studio/model";
import { BUCKET, customerRequest, filePath, storedSize } from "@/lib/studio/server";

/**
 * Customer attachments, uploaded straight to private storage:
 * "sign" returns a one-time upload URL, "confirm" records the file once it is really there.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/studio/requests/[ref]/files">) {
  const request = await customerRequest((await ctx.params).ref);
  if (!request) return json({ error: "not_found" }, 404);
  if (request.status !== "submitted" && request.status !== "under_review") return json({ error: "closed" }, 409);

  const body = await readJson<{ action: string; name: string; size: number; path: string }>(req);
  const supabase = db();
  const { count } = await supabase.from("studio_files").select("id", { count: "exact", head: true }).eq("request_id", request.id).eq("kind", "attachment");
  if ((count ?? 0) >= MAX_ATTACHMENTS) return json({ error: "limit" }, 409);

  if (body.action === "sign") {
    const name = String(body.name ?? "");
    if (!allowedAttachment(name, Number(body.size))) return json({ error: "type" }, 400);
    const path = filePath(request.id, "attachment", safeFileName(name));
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error || !data) {
      console.error("studio sign upload failed", error);
      return json({ error: "server" }, 500);
    }
    return json({ url: data.signedUrl, path });
  }

  if (body.action === "confirm") {
    const path = String(body.path ?? "");
    if (!path.startsWith(`${request.id}/attachment/`)) return json({ error: "bad_request" }, 400);
    const size = await storedSize(path);
    if (size === null) return json({ error: "missing" }, 400);
    const name = String(body.name ?? "").slice(0, 200) || path.split("/").pop()!;
    if (!allowedAttachment(name, size || 1)) {
      await supabase.storage.from(BUCKET).remove([path]);
      return json({ error: "type" }, 400);
    }
    const { error } = await supabase.from("studio_files").upsert({ request_id: request.id, kind: "attachment", path, name, size }, { onConflict: "path" });
    if (error) return json({ error: "server" }, 500);
    return json({ ok: true });
  }
  return json({ error: "bad_request" }, 400);
}
