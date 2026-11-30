import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allowedAttachment,
  blockedReason,
  finalReleased,
  makeReference,
  money,
  normalizeReference,
  requestTitle,
  safeFileName,
  splitQuote,
  stageOf,
  STATUSES,
  validateRequest,
} from "@/lib/studio/model";
import { CATEGORIES, CATEGORY_OPTIONS } from "@/content/studio";

const valid = {
  name: "Ama Fon",
  email: "Ama@Example.com ",
  whatsapp: "+237 677 11 22 33",
  category: "business",
  platform: "unsure",
  goal: "Prepare our monthly sales report from the branch spreadsheets.",
  problem: "It takes two days every month.",
  examples: "",
};

test("studio: a complete request is accepted and cleaned", () => {
  const r = validateRequest(valid);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.value.email, "ama@example.com");
    assert.equal(r.value.platform, "unsure");
  }
});

test("studio: missing or unknown answers are reported by field", () => {
  const r = validateRequest({ ...valid, email: "nope", whatsapp: "12", category: "robots", platform: "", goal: "short" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(r.fields.sort(), ["category", "email", "goal", "platform", "whatsapp"]);
});

test("studio: references are readable and normalise", () => {
  const ref = makeReference(new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7]));
  assert.match(ref, /^SK-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.equal(normalizeReference(` ${ref.toLowerCase()} `), ref);
  assert.equal(normalizeReference("SK-0000-1111"), null, "no 0 or 1");
  assert.equal(normalizeReference("../etc"), null);
});

test("studio: deposit is half, rounded up to 100 FCFA", () => {
  assert.deepEqual(splitQuote(30000), { deposit: 15000, balance: 15000 });
  assert.deepEqual(splitQuote(25050), { deposit: 12600, balance: 12450 });
  assert.deepEqual(splitQuote(100), { deposit: 100, balance: 0 });
  assert.equal(money(125000), "125 000 FCFA");
});

test("studio: no development without a confirmed deposit, no delivery without full payment", () => {
  const none = { quoted: false, depositPaid: false, balancePaid: false, hasFinal: false };
  assert.ok(blockedReason("awaiting_approval", none));
  assert.equal(blockedReason("under_review", none), null);
  const quoted = { ...none, quoted: true };
  assert.equal(blockedReason("awaiting_deposit", quoted), null);
  for (const s of ["confirmed", "in_development", "testing", "preview_ready", "awaiting_final_payment"] as const) {
    assert.ok(blockedReason(s, quoted), `${s} needs the deposit`);
    assert.equal(blockedReason(s, { ...quoted, depositPaid: true }), null);
  }
  const deposit = { ...quoted, depositPaid: true, hasFinal: true };
  assert.ok(blockedReason("delivered", deposit), "balance missing");
  assert.ok(blockedReason("delivered", { ...deposit, balancePaid: true, hasFinal: false }), "package missing");
  assert.equal(blockedReason("delivered", { ...deposit, balancePaid: true }), null);
  assert.equal(blockedReason("declined", none), null);
});

test("studio: the final package is released only after payment and release", () => {
  assert.equal(finalReleased("awaiting_final_payment", true), false);
  assert.equal(finalReleased("delivered", false), false);
  assert.equal(finalReleased("delivered", true), true);
  assert.equal(finalReleased("completed", true), true);
});

test("studio: every status belongs to a stage", () => {
  for (const s of STATUSES) assert.ok(stageOf(s) >= 0 && stageOf(s) <= 5);
  assert.equal(stageOf("submitted"), 0);
  assert.equal(stageOf("delivered"), 5);
});

test("studio: attachments are limited by type and size, names made safe", () => {
  assert.ok(allowedAttachment("Report Template.docx", 1000));
  assert.ok(!allowedAttachment("run.exe", 1000));
  assert.ok(!allowedAttachment("big.pdf", 11 * 1024 * 1024));
  assert.equal(safeFileName("../../Mes notes (final).PDF"), "Mes-notes-final.pdf");
  assert.equal(safeFileName(".env"), "env");
});

test("studio: titles come from the first sentence", () => {
  assert.equal(requestTitle("Write my reports. Also emails."), "Write my reports.");
  assert.ok(requestTitle("x".repeat(200)).length <= 80);
});

test("studio: catalogue has the six categories, each with described examples", () => {
  assert.equal(CATEGORIES.length, 6);
  assert.equal(CATEGORY_OPTIONS.at(-1)?.id, "other");
  for (const c of CATEGORIES) for (const e of c.examples) assert.ok(e.does.length > 30, e.title);
});
