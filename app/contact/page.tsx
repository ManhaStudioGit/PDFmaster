import { Mail, MessageCircle, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import SitePage from "../components/site/SitePage";
import { buttonClass } from "../components/ui/Button";
import { SUPPORT_EMAIL } from "../lib/site";

export const metadata: Metadata = {
  title: "Contact and Support",
  description: "Ask a question, report a bug or suggest a tool. Write to ManhaTools by email or on WhatsApp.",
};

const WHATSAPP = "8801682651827"; // Without the + for the link

function Way({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col items-start rounded-2xl border border-line bg-surface p-7 lg:p-10">
      <span className="grid size-[52px] place-items-center rounded-[14px] bg-tint text-accent"><Icon aria-hidden className="size-[26px]" /></span>
      <h2 className="mt-8 font-heading text-[22px] font-bold tracking-tight">{title}</h2>
      <p className="mb-9 mt-3 flex-1 text-base text-muted">{text}</p>
      {children}
    </section>
  );
}

export default function Contact() {
  return (
    <SitePage title="Get in touch" intro="Have a question, found a bug, or want to discuss a business partnership? I'd love to hear from you.">
      <div className="grid gap-5 md:grid-cols-2 lg:gap-8">
        <Way icon={Mail} title="Email support" text="Best for business inquiries, sponsorships, and detailed bug reports.">
          <a href={`mailto:${SUPPORT_EMAIL}?subject=ManhaTools%20Inquiry`} className={buttonClass("primary", "max-sm:w-full")}>Send email</a>
        </Way>
        <Way icon={MessageCircle} title="Quick chat" text="Need a quick answer? Message me directly on WhatsApp.">
          <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "max-sm:w-full")}>Chat on WhatsApp</a>
        </Way>
      </div>
      <section className="mt-16 border-t border-line pt-12 lg:mt-24">
        <h2 className="font-heading text-[22px] font-bold tracking-tight">Business and sponsorships</h2>
        <p className="mt-2 max-w-[65ch] text-base text-muted">
          ManhaTools is a free tool. If you are interested in sponsoring this project, placing ads, or partnering with us, please email us directly with the subject line <strong className="font-semibold text-ink">&quot;Partnership Inquiry&quot;</strong>.
        </p>
      </section>
    </SitePage>
  );
}
