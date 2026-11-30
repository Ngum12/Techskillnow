import type { Metadata } from "next";
import { Newsreader } from "next/font/google";
import { env } from "@/lib/env";
import { waLink } from "@/lib/whatsapp";
import { StudioFooter } from "@/components/studio/Chrome";

const display = Newsreader({ subsets: ["latin"], weight: ["400", "500"], style: ["normal", "italic"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: { default: "AI Skills Studio · TechSkillNow", template: "%s · AI Skills Studio" },
  description: "Tell us what you need. Our team reviews your request, builds a custom AI skill around the way you work, tests it and delivers it ready for use.",
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${display.variable} flex min-h-dvh flex-col bg-[#fbf9f4] text-navy`}>
      <div className="flex-1">{children}</div>
      <StudioFooter whatsapp={waLink(env.whatsappNumber, "Hello TechSkillNow, I have a question about AI Skills Studio.")} email={env.studioEmail} />
    </div>
  );
}
