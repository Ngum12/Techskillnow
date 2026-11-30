import Link from "next/link";
import Image from "next/image";
import logo from "@/public/TechKey Laptop Learning Logo.png";

export const wrap = "mx-auto w-full max-w-6xl px-5 sm:px-8";

/** A short rule and an uppercase label above a section title. */
export function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p className={`flex items-center gap-2.5 text-[0.68rem] font-bold uppercase tracking-[0.18em] ${light ? "text-[#e3b79f]" : "text-clay"}`}>
      <span className={`h-px w-6 shrink-0 ${light ? "bg-[#e3b79f]" : "bg-clay"}`} aria-hidden="true" />
      {children}
    </p>
  );
}

export function Arrow({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M5 12h14m-5-5 5 5-5 5" />
    </svg>
  );
}

export function Tick({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="m5 12 5 5 9-10" />
    </svg>
  );
}

/** Primary and secondary buttons for the studio pages: squarer and quieter than the course buttons. */
export const btnDark =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-navy px-6 text-[0.92rem] font-semibold text-white transition-colors hover:bg-navy-soft disabled:cursor-not-allowed disabled:opacity-50";
export const btnLine =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-navy/25 bg-white px-6 text-[0.92rem] font-semibold text-navy transition-colors hover:border-navy";
export const btnClay =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-clay px-6 text-[0.92rem] font-semibold text-white transition-colors hover:bg-[#87391a] disabled:cursor-not-allowed disabled:opacity-50";

type NavKey = "studio" | "orders" | null;

export function StudioHeader({ active }: { active: NavKey }) {
  const links: { href: string; label: string; key?: NavKey }[] = [
    { href: "/", label: "Home" },
    { href: "/#courses", label: "Courses" },
    { href: "/studio", label: "AI Skills Studio", key: "studio" },
    { href: "/studio/orders", label: "My Orders", key: "orders" },
    { href: "#contact", label: "Contact" },
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-[#fbf9f4]/95 backdrop-blur">
      <div className={`${wrap} flex h-16 items-center justify-between gap-4`}>
        <Link href="/" className="flex min-w-0 items-center gap-2.5 font-semibold text-navy" aria-label="TechSkillNow home">
          <Image src={logo} alt="" width={36} height={36} className="h-9 w-9 shrink-0 object-contain" />
          <span className="truncate text-[1rem] tracking-tight">TechSkillNow</span>
        </Link>
        <nav className="hidden items-center gap-7 text-[0.84rem] font-medium text-[#4a5266] md:flex" aria-label="Main">
          {links.map((l) => (
            <Link
              key={l.label}
              href={l.href}
              aria-current={l.key && l.key === active ? "page" : undefined}
              className={l.key && l.key === active ? "text-navy underline decoration-clay decoration-2 underline-offset-[6px]" : "hover:text-navy"}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <span className="hidden sm:block">
            <Link href="/studio/request" className={`${btnDark} min-h-10 px-4 text-[0.82rem]`}>
              Request a skill
            </Link>
          </span>
          {/* Phone menu without JavaScript */}
          <details className="group relative md:hidden">
            <summary className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-md border border-rule px-3 text-[0.82rem] font-semibold text-navy">
              Menu
              <svg viewBox="0 0 24 24" className="h-4 w-4 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <nav className="absolute right-0 top-12 w-56 rounded-md border border-rule bg-white py-2 shadow-[0_12px_32px_-12px_rgba(20,28,51,0.25)]" aria-label="Main">
              {links.map((l) => (
                <Link key={l.label} href={l.href} className="block px-4 py-2.5 text-[0.9rem] text-navy hover:bg-paper">
                  {l.label}
                </Link>
              ))}
              <Link href="/studio/request" className="mx-3 mt-2 flex min-h-11 items-center justify-center rounded-md bg-navy text-[0.85rem] font-semibold text-white">
                Request a skill
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

export function StudioFooter({ whatsapp, email }: { whatsapp: string; email: string }) {
  return (
    <footer id="contact" className="scroll-mt-16 bg-navy text-[#c7cde0]">
      <div className={`${wrap} grid gap-10 py-12 md:grid-cols-[1.3fr_1fr_1fr] md:py-16`}>
        <div>
          <p className="font-display text-[1.6rem] leading-tight text-white">Talk to the team.</p>
          <p className="mt-3 max-w-sm text-[0.88rem] leading-relaxed">
            Questions about a request, a quotation or a delivery? Message us directly. A member of the team will reply, usually within one working day.
          </p>
        </div>
        <div>
          <p className="text-[0.75rem] font-bold uppercase tracking-[0.14em] text-white">Contact</p>
          <ul className="mt-4 space-y-2.5 text-[0.88rem]">
            <li>
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                WhatsApp
              </a>
            </li>
            {email && (
              <li>
                <a href={`mailto:${email}`} className="break-all hover:text-white">
                  {email}
                </a>
              </li>
            )}
            <li>
              <Link href="/studio/orders" className="hover:text-white">
                Follow a request
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-[0.75rem] font-bold uppercase tracking-[0.14em] text-white">TechSkillNow</p>
          <ul className="mt-4 space-y-2.5 text-[0.88rem]">
            <li>
              <Link href="/#courses" className="hover:text-white">
                Courses
              </Link>
            </li>
            <li>
              <Link href="/studio" className="hover:text-white">
                AI Skills Studio
              </Link>
            </li>
            <li>
              <Link href="/redeem" className="hover:text-white">
                I have a code
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className={`${wrap} py-5 text-[0.75rem]`}>© {new Date().getFullYear()} TechSkillNow</p>
      </div>
    </footer>
  );
}
