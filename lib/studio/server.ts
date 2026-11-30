import "server-only";
import { randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/supabase-admin";
import { paymentStatus } from "@/lib/fapshi";
import { makeReference, normalizeReference, type Status } from "./model";

export const BUCKET = "studio";
const COOKIE = "tsn_studio";
const MAX_SAVED = 20;

export type StudioRequest = {
  id: string;
  reference: string;
  access_token: string;
  name: string;
  email: string;
  whatsapp: string;
  category: string;
  platform: string;
  goal: string;
  problem: string;
  examples: string;
  status: Status;
  feasibility: string | null;
  scope: string | null;
  target_platform: string | null;
  quote_amount: number | null;
  deposit_amount: number | null;
  balance_amount: number | null;
  delivery_date: string | null;
  quote_sent_at: string | null;
  approved_at: string | null;
  deposit_paid_at: string | null;
  balance_paid_at: string | null;
  released_at: string | null;
  test_notes: string | null;
  created_at: string;
  updated_at: string;
};

export type StudioFile = { id: string; request_id: string; kind: "attachment" | "preview" | "final"; path: string; name: string; size: number; created_at: string };
export type StudioUpdate = { id: number; request_id: string; body: string; internal: boolean; created_at: string };
export type StudioPayment = {
  id: string;
  request_id: string;
  stage: "deposit" | "balance";
  amount: number;
  method: "fapshi" | "manual";
  trans_id: string | null;
  status: "pending" | "paid" | "failed" | "expired";
  note: string | null;
  last_checked_at: string | null;
  created_at: string;
  paid_at: string | null;
};

export function newReference() {
  return makeReference(randomBytes(8));
}
export function newAccessToken() {
  return randomBytes(24).toString("hex");
}
export function hashIp(ip: string) {
  return createHash("sha256").update(`studio:${ip}`).digest("hex").slice(0, 32);
}

function sameToken(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** The private link a customer uses to open their request on any device. */
export function privateLink(appUrl: string, r: Pick<StudioRequest, "reference" | "access_token">) {
  return `${appUrl}/studio/open?r=${r.reference}&k=${r.access_token}`;
}

/** Requests this browser has opened, as reference → key. */
async function savedKeys(): Promise<Map<string, string>> {
  const raw = (await cookies()).get(COOKIE)?.value ?? "";
  const map = new Map<string, string>();
  for (const part of raw.split(",")) {
    const [ref, key] = part.split(".");
    const r = normalizeReference(ref ?? "");
    if (r && key && /^[0-9a-f]{48}$/.test(key)) map.set(r, key);
  }
  return map;
}

/** Remembers a request in this browser. Only call from a Route Handler (cookies are written). */
export async function rememberRequest(reference: string, token: string) {
  const map = await savedKeys();
  map.delete(reference);
  const entries = [[reference, token], ...map.entries()].slice(0, MAX_SAVED);
  (await cookies()).set(COOKIE, entries.map(([r, k]) => `${r}.${k}`).join(","), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

/** Loads a request by reference and key. Wrong key and unknown reference look the same. */
export async function requestByKey(reference: string, key: string): Promise<StudioRequest | null> {
  const ref = normalizeReference(reference);
  if (!ref || !/^[0-9a-f]{48}$/.test(key)) return null;
  const { data } = await db().from("studio_requests").select("*").eq("reference", ref).maybeSingle();
  const row = data as StudioRequest | null;
  return row && sameToken(row.access_token, key) ? row : null;
}

/** The request, if this browser holds its private key. */
export async function customerRequest(reference: string): Promise<StudioRequest | null> {
  const ref = normalizeReference(reference);
  if (!ref) return null;
  const key = (await savedKeys()).get(ref);
  return key ? requestByKey(ref, key) : null;
}

/** All requests this browser holds keys for, newest first. */
export async function customerRequests(): Promise<StudioRequest[]> {
  const map = await savedKeys();
  if (!map.size) return [];
  const { data } = await db().from("studio_requests").select("*").in("reference", [...map.keys()]);
  return ((data ?? []) as StudioRequest[])
    .filter((r) => sameToken(r.access_token, map.get(r.reference) ?? ""))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function addUpdate(requestId: string, body: string, internal = false) {
  const text = body.trim().slice(0, 4000);
  if (!text) return;
  await db().from("studio_updates").insert({ request_id: requestId, body: text, internal });
}

export function filePath(requestId: string, kind: StudioFile["kind"], safeName: string) {
  return `${requestId}/${kind}/${randomBytes(4).toString("hex")}-${safeName}`;
}

/** Size of an uploaded object, or null if it is not in the bucket. */
export async function storedSize(path: string): Promise<number | null> {
  const slash = path.lastIndexOf("/");
  const { data } = await db().storage.from(BUCKET).list(path.slice(0, slash), { search: path.slice(slash + 1), limit: 5 });
  const hit = data?.find((o) => o.name === path.slice(slash + 1));
  if (!hit) return null;
  const size = (hit.metadata as { size?: number } | null)?.size;
  return typeof size === "number" ? size : 0;
}

/**
 * Checks a pending online payment with Fapshi and records it if paid.
 * Throttled to one Fapshi call per 10 seconds per payment.
 */
export async function syncStudioPayment(p: StudioPayment, { force = false } = {}) {
  if (p.status !== "pending" || p.method !== "fapshi" || !p.trans_id) return;
  if (!force && p.last_checked_at && Date.now() - new Date(p.last_checked_at).getTime() < 10_000) return;
  const supabase = db();
  await supabase.from("studio_payments").update({ last_checked_at: new Date().toISOString() }).eq("id", p.id);

  const result = await paymentStatus(p.trans_id);
  if (result.status === "SUCCESSFUL") {
    if (typeof result.amount === "number" && result.amount < p.amount) {
      console.error("Fapshi amount lower than studio payment", p.id, result.amount, p.amount);
      return;
    }
    const { data: won } = await supabase.rpc("mark_studio_payment_paid", { p_payment: p.id });
    if (won) {
      await addUpdate(p.request_id, p.stage === "deposit" ? "Deposit received by Mobile Money. Your project is confirmed." : "Final payment received by Mobile Money. We will release your package shortly.");
    }
  } else if (result.status === "FAILED" || result.status === "EXPIRED") {
    await supabase
      .from("studio_payments")
      .update({ status: result.status === "FAILED" ? "failed" : "expired" })
      .eq("id", p.id)
      .eq("status", "pending");
  }
}

/** Re-checks any pending online payments for a request. Errors are logged, never shown. */
export async function syncPendingPayments(requestId: string) {
  const { data } = await db().from("studio_payments").select("*").eq("request_id", requestId).eq("status", "pending").eq("method", "fapshi");
  for (const p of (data ?? []) as StudioPayment[]) {
    try {
      await syncStudioPayment(p);
    } catch (e) {
      console.error("studio payment sync failed", p.id, e);
    }
  }
}
