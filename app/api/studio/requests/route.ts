import { db } from "@/lib/supabase-admin";
import { json, readJson } from "@/lib/http";
import { validateRequest } from "@/lib/studio/model";
import { addUpdate, hashIp, newAccessToken, newReference, rememberRequest } from "@/lib/studio/server";

const MAX_PER_HOUR = 5;

/** A visitor submits a skill request. It starts as "submitted": nothing is charged and nothing is confirmed. */
export async function POST(req: Request) {
  const body = await readJson<Record<string, unknown>>(req);
  // Hidden field that people never fill in; form-filling bots usually do.
  if (String(body.website ?? "")) return json({ error: "server" }, 400);

  const checked = validateRequest(body);
  if (!checked.ok) return json({ error: "invalid", fields: checked.fields }, 400);

  const supabase = db();
  const ip = hashIp((req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown");
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await supabase.from("studio_requests").select("id", { count: "exact", head: true }).eq("ip_hash", ip).gte("created_at", since);
  if ((count ?? 0) >= MAX_PER_HOUR) return json({ error: "too_many" }, 429);

  const token = newAccessToken();
  for (let tries = 0; tries < 4; tries++) {
    const reference = newReference();
    const { data, error } = await supabase
      .from("studio_requests")
      .insert({ ...checked.value, reference, access_token: token, ip_hash: ip })
      .select("id, reference")
      .single();
    if (!error && data) {
      await addUpdate(data.id, "Request received. A member of the team will read it and contact you, usually within one working day.");
      await rememberRequest(data.reference, token);
      return json({ reference: data.reference });
    }
    if (error?.code !== "23505") {
      console.error("studio request insert failed", error);
      return json({ error: "server" }, 500);
    }
  }
  return json({ error: "server" }, 500);
}
