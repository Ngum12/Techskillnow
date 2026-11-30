"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { btnClay, btnDark, btnLine } from "./Chrome";

async function post(url: string) {
  const res = await fetch(url, { method: "POST" });
  return { ok: res.ok, body: await res.json().catch(() => ({})) };
}

/** Approve a quotation. Development still waits for the deposit. */
export function ApproveButton({ reference, askLink }: { reference: string; askLink: string }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  return (
    <div>
      <div className="flex flex-col gap-3 min-[440px]:flex-row">
        <button
          type="button"
          disabled={state === "busy"}
          className={btnDark}
          onClick={async () => {
            setState("busy");
            const { ok } = await post(`/api/studio/requests/${reference}/approve`);
            if (!ok) return setState("error");
            router.refresh();
          }}
        >
          {state === "busy" ? "Approving…" : "Approve quotation"}
        </button>
        <a href={askLink} target="_blank" rel="noopener noreferrer" className={btnLine}>
          Ask a question
        </a>
      </div>
      {state === "error" && <p className="mt-3 text-[0.85rem] font-semibold text-err">We could not record your approval. Please refresh the page and try again.</p>}
    </div>
  );
}

/** Starts a Mobile Money payment; the amount is decided on the server from the quotation. */
export function PayButton({ reference, label }: { reference: string; label: string }) {
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  return (
    <div>
      <button
        type="button"
        disabled={state === "busy"}
        className={btnClay}
        onClick={async () => {
          setState("busy");
          const { ok, body } = await post(`/api/studio/requests/${reference}/pay`);
          if (!ok || !body.link) return setState("error");
          window.location.href = body.link;
        }}
      >
        {state === "busy" ? "Opening payment…" : label}
      </button>
      {state === "error" && <p className="mt-3 text-[0.85rem] font-semibold text-err">The payment page could not be opened. Please try again, or contact us on WhatsApp.</p>}
    </div>
  );
}

export function CopyLink({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <input readOnly value={link} aria-label="Your private link" onFocus={(e) => e.currentTarget.select()} className="min-h-11 min-w-0 flex-1 rounded-md border border-rule bg-white px-3 font-mono text-[0.72rem] text-navy" />
      <button
        type="button"
        className={`${btnLine} min-h-11 px-4`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
          } catch {
            // Clipboard blocked: the field is selectable instead.
          }
        }}
      >
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}

/** After returning from the payment page, re-checks a few times while the payment is still pending. */
export function PaymentWatcher() {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const timer = setInterval(() => {
      n += 1;
      router.refresh();
      if (n >= 12) clearInterval(timer);
    }, 6000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
