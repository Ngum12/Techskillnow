import Link from "next/link";
import { env } from "@/lib/env";
import { waLink } from "@/lib/whatsapp";
import { customerRequests } from "@/lib/studio/server";
import { day, requestTitle } from "@/lib/studio/model";
import { Arrow, Eyebrow, StudioHeader, btnDark, btnLine, wrap } from "@/components/studio/Chrome";
import { StatusPill } from "@/components/studio/Status";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Orders" };

export default async function OrdersPage({ searchParams }: PageProps<"/studio/orders">) {
  const { link } = await searchParams;
  const requests = await customerRequests();
  const help = waLink(env.whatsappNumber, "Hello TechSkillNow, I need the private link for my AI Skills Studio request. My reference is: ");

  return (
    <>
      <StudioHeader active="orders" />
      <main className="bg-paper">
        <div className={`${wrap} min-h-[60vh] pb-16 pt-10 md:pb-24 md:pt-14`}>
          <Eyebrow>My Orders</Eyebrow>
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h1 className="font-display text-[2.2rem] leading-[1.06] tracking-tight sm:text-[2.8rem]">Your skill requests</h1>
            <Link href="/studio/request" className={`${btnLine} self-start sm:self-auto`}>
              New request
            </Link>
          </div>

          {link === "invalid" && (
            <p className="mt-6 rounded-md bg-warn-soft px-4 py-3 text-[0.9rem] text-warn">That link did not open a request. Please check you copied the whole link, or ask us to send it again.</p>
          )}

          {requests.length > 0 ? (
            <ul className="mt-8 divide-y divide-rule overflow-hidden rounded-md border border-rule bg-white">
              {requests.map((r) => (
                <li key={r.id}>
                  <Link href={`/studio/orders/${r.reference}`} className="grid gap-2 px-5 py-5 transition-colors hover:bg-[#fdfcf8] sm:grid-cols-[1fr_auto] sm:items-center sm:gap-6 sm:px-6">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="font-mono text-[0.75rem] text-[#6b7180]">{r.reference}</span>
                        <StatusPill status={r.status} />
                      </div>
                      <p className="mt-2 truncate text-[1rem] font-semibold">{requestTitle(r.goal)}</p>
                      <p className="mt-1 text-[0.8rem] text-[#6b7180]">
                        Submitted {day(r.created_at)}
                        {r.delivery_date && ` · Estimated delivery ${day(r.delivery_date)}`}
                      </p>
                    </div>
                    <span className="hidden items-center gap-1 text-[0.85rem] font-semibold text-clay sm:flex">
                      Open
                      <Arrow />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-8 rounded-md border border-rule bg-white p-6 sm:p-10">
              <p className="font-display text-[1.5rem] leading-tight">No requests on this device yet.</p>
              <p className="mt-3 max-w-xl text-[0.92rem] leading-relaxed text-[#4a5266]">
                Requests appear here on the phone or computer you sent them from. On another device, open the private link shown when you sent your request. Lost it? Message us
                your reference and we will send it again.
              </p>
              <div className="mt-6 flex flex-col gap-3 min-[440px]:flex-row">
                <Link href="/studio/request" className={btnDark}>
                  Request a Custom Skill
                </Link>
                <a href={help} target="_blank" rel="noopener noreferrer" className={btnLine}>
                  Get my link on WhatsApp
                </a>
              </div>
            </div>
          )}
          <p className="mt-6 text-[0.8rem] leading-relaxed text-[#6b7180]">
            For your privacy, a request opens only with its private link. Its reference number alone is not enough.
          </p>
        </div>
      </main>
    </>
  );
}
