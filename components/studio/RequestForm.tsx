"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Arrow, btnDark } from "./Chrome";
import { allowedAttachment, formatBytes, MAX_ATTACHMENT_BYTES } from "@/lib/studio/model";

type Option = { id: string; label: string };

const FIELD_MESSAGE: Record<string, string> = {
  name: "Please enter your full name.",
  email: "Please enter an email address we can reach you at.",
  whatsapp: "Please enter your WhatsApp number, with the country code if outside Cameroon.",
  category: "Please choose the kind of skill, or \"Something else\".",
  platform: "Please choose a platform, or \"I'm not sure\".",
  goal: "Please tell us a little more about what the skill should do (a sentence or two).",
  problem: "Please describe the problem you want to solve.",
};

const label = "block text-[0.9rem] font-semibold text-navy";
const hint = "mt-1 text-[0.8rem] leading-relaxed text-[#6b7180]";
const input =
  "mt-2 block w-full rounded-md border border-[#d6cebd] bg-white px-3.5 py-3 text-[0.95rem] text-navy placeholder:text-[#a3a8b3] focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/10";
const errorText = "mt-1.5 text-[0.8rem] font-semibold text-err";

function Choice({ name, option, checked, onChange }: { name: string; option: Option; checked: boolean; onChange: () => void }) {
  return (
    <label
      className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-[0.88rem] transition-colors ${
        checked ? "border-navy bg-navy text-white" : "border-[#d6cebd] bg-white text-navy hover:border-navy/60"
      }`}
    >
      <input type="radio" name={name} value={option.id} checked={checked} onChange={onChange} className="sr-only" />
      <span className={`h-3.5 w-3.5 shrink-0 rounded-full border ${checked ? "border-white bg-white ring-2 ring-inset ring-navy" : "border-[#b9b2a3]"}`} aria-hidden="true" />
      {option.label}
    </label>
  );
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-rule pt-7 first:border-t-0 first:pt-0">
      <legend className="flex items-baseline gap-3">
        <span className="font-mono text-[0.72rem] text-clay">{String(n).padStart(2, "0")}</span>
        <span className="font-display text-[1.45rem] leading-tight">{title}</span>
      </legend>
      <div className="mt-6 space-y-6">{children}</div>
    </fieldset>
  );
}

export function RequestForm({ categories, platforms, initialCategory, maxFiles }: { categories: Option[]; platforms: Option[]; initialCategory: string; maxFiles: number }) {
  const router = useRouter();
  const [category, setCategory] = useState(initialCategory);
  const [platform, setPlatform] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "sending" | "uploading" | "error" | "too_many">("idle");
  const [progress, setProgress] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...files];
    let rejected = "";
    for (const f of Array.from(list)) {
      if (next.length >= maxFiles) {
        rejected = `You can attach up to ${maxFiles} files.`;
        break;
      }
      if (!allowedAttachment(f.name, f.size)) {
        rejected = f.size > MAX_ATTACHMENT_BYTES ? `"${f.name}" is larger than 10 MB.` : `"${f.name}" is not a supported file type.`;
        continue;
      }
      if (!next.some((x) => x.name === f.name && x.size === f.size)) next.push(f);
    }
    setFiles(next);
    setFileError(rejected);
    if (fileInput.current) fileInput.current.value = "";
  }

  async function upload(reference: string): Promise<boolean> {
    let ok = true;
    for (const [i, file] of files.entries()) {
      setProgress(`Uploading file ${i + 1} of ${files.length}…`);
      try {
        const api = `/api/studio/requests/${reference}/files`;
        const sign = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "sign", name: file.name, size: file.size }) });
        if (!sign.ok) throw new Error("sign");
        const { url, path } = await sign.json();
        const put = await fetch(url, { method: "PUT", headers: { "Content-Type": file.type || "application/octet-stream", "x-upsert": "false" }, body: file });
        if (!put.ok) throw new Error("upload");
        const done = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "confirm", path, name: file.name }) });
        if (!done.ok) throw new Error("confirm");
      } catch {
        ok = false;
      }
    }
    return ok;
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    setStatus("sending");
    setErrors([]);
    try {
      const res = await fetch("/api/studio/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, category, platform }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 400 && Array.isArray(body.fields)) {
        setErrors(body.fields);
        setStatus("idle");
        document.getElementById(`field-${body.fields[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      if (res.status === 429) return setStatus("too_many");
      if (!res.ok || !body.reference) return setStatus("error");

      let filesOk = true;
      if (files.length) {
        setStatus("uploading");
        filesOk = await upload(body.reference);
      }
      router.push(`/studio/orders/${body.reference}?new=1${filesOk ? "" : "&files=failed"}`);
    } catch {
      setStatus("error");
    }
  }

  const err = (field: string) => (errors.includes(field) ? <p className={errorText}>{FIELD_MESSAGE[field]}</p> : null);
  const busy = status === "sending" || status === "uploading";

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-10 rounded-md border border-rule bg-white p-5 sm:p-9">
      {/* Left empty by people; filled by some bots. */}
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Section n={1} title="About you">
        <div id="field-name">
          <label htmlFor="name" className={label}>
            Full name
          </label>
          <input id="name" name="name" autoComplete="name" className={input} required />
          {err("name")}
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div id="field-email">
            <label htmlFor="email" className={label}>
              Email address
            </label>
            <input id="email" name="email" type="email" autoComplete="email" inputMode="email" className={input} required />
            {err("email")}
          </div>
          <div id="field-whatsapp">
            <label htmlFor="whatsapp" className={label}>
              WhatsApp number
            </label>
            <input id="whatsapp" name="whatsapp" type="tel" autoComplete="tel" inputMode="tel" placeholder="6XX XXX XXX" className={input} required />
            {err("whatsapp")}
          </div>
        </div>
        <p className={hint}>We use these only to discuss your request. We usually reach out on WhatsApp first.</p>
      </Section>

      <Section n={2} title="The skill you need">
        <div id="field-category" role="radiogroup" aria-labelledby="category-label">
          <p id="category-label" className={label}>
            What kind of skill is it?
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {categories.map((c) => (
              <Choice key={c.id} name="category" option={c} checked={category === c.id} onChange={() => setCategory(c.id)} />
            ))}
          </div>
          {err("category")}
        </div>

        <div id="field-platform" role="radiogroup" aria-labelledby="platform-label">
          <p id="platform-label" className={label}>
            Which AI platform will you use it on?
          </p>
          <p className={hint}>If you are not sure, that is completely fine. We will recommend one and explain why.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {platforms.map((p) => (
              <Choice key={p.id} name="platform" option={p} checked={platform === p.id} onChange={() => setPlatform(p.id)} />
            ))}
          </div>
          {err("platform")}
        </div>

        <div id="field-goal">
          <label htmlFor="goal" className={label}>
            What should the skill do for you?
          </label>
          <p className={hint}>Describe the job it should take on. For example: &ldquo;Turn the sales figures my branches send each month into a report in our company format.&rdquo;</p>
          <textarea id="goal" name="goal" rows={5} maxLength={3000} className={input} required />
          {err("goal")}
        </div>

        <div id="field-problem">
          <label htmlFor="problem" className={label}>
            What problem are you trying to solve?
          </label>
          <p className={hint}>What takes too long, goes wrong or is hard to do today?</p>
          <textarea id="problem" name="problem" rows={4} maxLength={3000} className={input} required />
          {err("problem")}
        </div>

        <div id="field-examples">
          <label htmlFor="examples" className={label}>
            Examples of the results you expect <span className="font-normal text-[#6b7180]">(optional)</span>
          </label>
          <p className={hint}>What would a good result look like? Paste a short example or describe it.</p>
          <textarea id="examples" name="examples" rows={4} maxLength={3000} className={input} />
        </div>
      </Section>

      <Section n={3} title="Supporting files">
        <div>
          <p className={hint + " mt-0"}>
            Optional. Templates, sample documents or screenshots help us understand your work. Up to {maxFiles} files, 10 MB each (PDF, Word, Excel, PowerPoint, text, images or ZIP).
            Files are stored privately and only our team can open them.
          </p>
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              addFiles(e.dataTransfer.files);
            }}
            className="mt-4 flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-[#c9c0ae] bg-paper/60 px-4 py-5 text-center hover:border-navy/60">
            <span className="text-[0.9rem] font-semibold">Choose files</span>
            <span className="text-[0.78rem] text-[#6b7180]">or drop them here</span>
            <input
              ref={fileInput}
              type="file"
              multiple
              className="sr-only"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.md,.json,.png,.jpg,.jpeg,.webp,.zip"
              onChange={(e) => addFiles(e.target.files)}
            />
          </label>
          {fileError && <p className={errorText}>{fileError}</p>}
          {files.length > 0 && (
            <ul className="mt-3 divide-y divide-rule rounded-md border border-rule">
              {files.map((f) => (
                <li key={f.name + f.size} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[0.85rem]">
                  <span className="min-w-0 truncate">{f.name}</span>
                  <span className="flex shrink-0 items-center gap-3 text-[#6b7180]">
                    {formatBytes(f.size)}
                    <button type="button" onClick={() => setFiles(files.filter((x) => x !== f))} className="min-h-9 px-1 font-semibold text-err" aria-label={`Remove ${f.name}`}>
                      Remove
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Section>

      <div className="border-t border-rule pt-7">
        {status === "error" && <p className="mb-4 rounded-md bg-err-soft px-4 py-3 text-[0.88rem] text-err">Something went wrong and your request was not sent. Please try again in a moment.</p>}
        {status === "too_many" && (
          <p className="mb-4 rounded-md bg-warn-soft px-4 py-3 text-[0.88rem] text-warn">You have sent several requests in the last hour. Please wait a little, or contact us on WhatsApp.</p>
        )}
        {errors.length > 0 && <p className="mb-4 text-[0.88rem] font-semibold text-err">Please check the highlighted questions above.</p>}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[0.8rem] leading-relaxed text-[#6b7180]">By sending this you agree that our team may contact you about your request.</p>
          <button type="submit" disabled={busy} className={`${btnDark} shrink-0`}>
            {status === "sending" ? "Sending…" : status === "uploading" ? progress : "Send my request"}
            {!busy && <Arrow />}
          </button>
        </div>
      </div>
    </form>
  );
}
