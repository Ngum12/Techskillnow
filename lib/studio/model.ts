/**
 * AI Skills Studio: the rules of a custom skill request, shared by the customer pages, the admin and the API.
 * Pure functions only, so they can be tested without a database.
 */

export const STATUSES = [
  "submitted",
  "under_review",
  "awaiting_approval",
  "awaiting_deposit",
  "confirmed",
  "in_development",
  "testing",
  "preview_ready",
  "awaiting_final_payment",
  "delivered",
  "completed",
  "declined",
] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  submitted: "Request submitted",
  under_review: "Under review",
  awaiting_approval: "Awaiting quotation approval",
  awaiting_deposit: "Awaiting deposit",
  confirmed: "Confirmed",
  in_development: "In development",
  testing: "Testing",
  preview_ready: "Preview ready",
  awaiting_final_payment: "Awaiting final payment",
  delivered: "Delivered",
  completed: "Completed",
  declined: "Not taken forward",
};

/** What the status means for the customer, in plain words. */
export const STATUS_NOTE: Record<Status, string> = {
  submitted: "We have your request. A member of the team will read it and get back to you.",
  under_review: "We are assessing what is possible and may contact you with questions.",
  awaiting_approval: "Your quotation is ready. Read the scope, price and delivery date below, then approve it or ask us a question.",
  awaiting_deposit: "Thank you for approving. Development starts once the 50% deposit is confirmed.",
  confirmed: "Your deposit is confirmed. Your project is scheduled with the team.",
  in_development: "We are building your skill against the agreed scope.",
  testing: "We are testing your skill against the agreed requirements.",
  preview_ready: "A preview is ready for you to look at.",
  awaiting_final_payment: "Your skill is finished. Pay the remaining balance to receive the full package.",
  delivered: "Your finished skill is ready to download, with its installation guide.",
  completed: "This project is complete. Thank you for working with us.",
  declined: "We were not able to take this request forward. See the message from the team below.",
};

/** The six customer-facing stages, in order. Each status maps to the stage it belongs to. */
export const STAGES = ["Request", "Review", "Quotation", "Deposit", "Build and test", "Delivery"] as const;
export function stageOf(status: Status): number {
  switch (status) {
    case "submitted":
      return 0;
    case "under_review":
    case "declined":
      return 1;
    case "awaiting_approval":
      return 2;
    case "awaiting_deposit":
      return 3;
    case "confirmed":
    case "in_development":
    case "testing":
      return 4;
    default:
      return 5;
  }
}

export function isStatus(x: unknown): x is Status {
  return typeof x === "string" && (STATUSES as readonly string[]).includes(x);
}

/** Facts about a request that decide which statuses the team may move it to. */
export type Gate = { quoted: boolean; depositPaid: boolean; balancePaid: boolean; hasFinal: boolean };

const AFTER_DEPOSIT: Status[] = ["confirmed", "in_development", "testing", "preview_ready", "awaiting_final_payment"];

/**
 * Why the team cannot set this status yet, or null if it can.
 * Nothing becomes paid development without a confirmed deposit, and nothing is delivered without the balance.
 */
export function blockedReason(to: Status, g: Gate): string | null {
  if ((to === "awaiting_approval" || to === "awaiting_deposit") && !g.quoted) return "Send a quotation first.";
  if (AFTER_DEPOSIT.includes(to) && !g.depositPaid) return "The deposit has not been confirmed.";
  if (to === "delivered" || to === "completed") {
    if (!g.depositPaid || !g.balancePaid) return "The full payment has not been confirmed.";
    if (!g.hasFinal) return "Upload the final skill package first.";
  }
  return null;
}

/** Statuses at which the customer can see previews, and the final package. */
export const PREVIEW_VISIBLE: Status[] = ["preview_ready", "awaiting_final_payment", "delivered", "completed"];
export function finalReleased(status: Status, balancePaid: boolean): boolean {
  return balancePaid && (status === "delivered" || status === "completed");
}

/** 50% deposit, rounded up to the nearest 100 FCFA; the balance is the rest. */
export function splitQuote(total: number): { deposit: number; balance: number } {
  const deposit = Math.min(total, Math.ceil(total / 2 / 100) * 100);
  return { deposit, balance: total - deposit };
}

// No 0/O or 1/I, so a reference can be read out over the phone.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** A short, readable reference such as SK-7K3M-Q9TD. Not a secret: the private link carries a separate key. */
export function makeReference(bytes: Uint8Array): string {
  const chars = Array.from(bytes.slice(0, 8), (b) => ALPHABET[b % ALPHABET.length]).join("");
  return `SK-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

export function normalizeReference(raw: string): string | null {
  const s = raw.trim().toUpperCase().replace(/\s+/g, "");
  return /^SK-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(s) ? s : null;
}

export const CATEGORY_IDS = ["business", "education", "career", "marketing", "software", "content", "other"] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export const PLATFORMS = [
  { id: "unsure", label: "I'm not sure, please advise me" },
  { id: "chatgpt", label: "ChatGPT" },
  { id: "claude", label: "Claude" },
  { id: "gemini", label: "Google Gemini" },
  { id: "copilot", label: "Microsoft Copilot" },
  { id: "other", label: "Something else (tell us below)" },
] as const;

export type RequestInput = {
  name: string;
  email: string;
  whatsapp: string;
  category: CategoryId;
  platform: string;
  goal: string;
  problem: string;
  examples: string;
};

const clean = (v: unknown, max: number) =>
  String(v ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .trim()
    .slice(0, max);

/** Checks a submitted request. Returns the cleaned request, or the names of the fields to fix. */
export function validateRequest(body: Record<string, unknown>): { ok: true; value: RequestInput } | { ok: false; fields: string[] } {
  const value: RequestInput = {
    name: clean(body.name, 120),
    email: clean(body.email, 200).toLowerCase(),
    whatsapp: clean(body.whatsapp, 30),
    category: clean(body.category, 20) as CategoryId,
    platform: clean(body.platform, 20),
    goal: clean(body.goal, 3000),
    problem: clean(body.problem, 3000),
    examples: clean(body.examples, 3000),
  };
  const fields: string[] = [];
  if (value.name.length < 2) fields.push("name");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.email)) fields.push("email");
  if (value.whatsapp.replace(/\D/g, "").length < 8) fields.push("whatsapp");
  if (!(CATEGORY_IDS as readonly string[]).includes(value.category)) fields.push("category");
  if (!PLATFORMS.some((p) => p.id === value.platform)) fields.push("platform");
  if (value.goal.length < 20) fields.push("goal");
  if (value.problem.length < 10) fields.push("problem");
  return fields.length ? { ok: false, fields } : { ok: true, value };
}

export const MAX_ATTACHMENTS = 5;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_TEAM_FILE_BYTES = 50 * 1024 * 1024;
const ATTACHMENT_TYPES = /\.(pdf|docx?|xlsx?|csv|pptx?|txt|md|json|png|jpe?g|webp|zip)$/i;

export function allowedAttachment(name: string, size: number): boolean {
  return ATTACHMENT_TYPES.test(name) && size > 0 && size <= MAX_ATTACHMENT_BYTES;
}

/** A storage-safe file name that keeps the extension and something readable. */
export function safeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "file";
  const dot = base.lastIndexOf(".");
  const ext = dot > 0 ? base.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) : "";
  const stem = (dot > 0 ? base.slice(0, dot) : base)
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 60);
  return `${stem || "file"}${ext ? `.${ext}` : ""}`;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/** A short title for a request: the first sentence of what the customer asked for. */
export function requestTitle(goal: string): string {
  const first = goal.split(/(?<=[.!?])\s|\n/)[0]?.trim() ?? "";
  return first.length > 80 ? `${first.slice(0, 77).trimEnd()}…` : first || "Custom skill";
}

export function money(n: number): string {
  return `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} FCFA`;
}

export function day(iso: string): string {
  return new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}
