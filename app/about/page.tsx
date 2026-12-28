import type { Metadata } from "next";
import Link from "next/link";
import SitePage from "../components/site/SitePage";
import StructuredData from "../components/site/StructuredData";
import { countTools } from "../lib/catalog";
import { CATEGORIES } from "../lib/categories";
import { SITE_URL, SUPPORT_EMAIL } from "../lib/site";
import { siteData } from "../lib/structuredData";
import { ALL_TOOLS } from "../lib/tools";

export const metadata: Metadata = {
  title: "About: How the Tools Work Without Upload",
  description: "ManhaTools is a product by Manha Studio. See how its tools work inside your browser, how to check that nothing is uploaded, and what they can't do.",
};

const counts = CATEGORIES.map(({ slug, name }) => ({ name, ready: countTools([slug]).ready })).filter(({ ready }) => ready > 0);

const PARTS: { title: string; text: React.ReactNode }[] = [
  {
    title: "What ManhaTools is",
    text: <>ManhaTools is a website with {ALL_TOOLS.length} tools for PDFs, pictures, video, sound and documents. It is a product by <a href="https://manhastudio.com">Manha Studio</a> and opened in December 2026. You can use it without an account.</>,
  },
  {
    title: "Where your files go",
    text: "Nowhere. Most online tools send your file to a server, change it there and send it back. ManhaTools sends the tool to you instead. Your browser opens the file, changes it and saves the result on your device.",
  },
  {
    title: "How to check it yourself",
    text: <>Open two PDFs in <Link href="/merge">Merge PDF</Link>. Then switch off the internet and press &quot;Merge and save&quot;. You still get the new file, because no server is needed. The page has to be online while it opens the files, because parts of the tool load at that moment.</>,
  },
  {
    title: "What it costs",
    text: <>Most tools are free without a limit. Edit, Sign, Redact, Protect and PDF to Word share 25 free files, or 50 with a free account. Paid plans are planned. See <Link href="/pricing">Pricing</Link>.</>,
  },
  {
    title: "What it can't do",
    text: "Your own device does the work, so very large files can be too much for an old phone. PDF to Word doesn't keep tables and columns. Text recognition reads Bangla and English only. Each tool says what it leaves out before you choose a file.",
  },
  {
    title: "Who to talk to",
    text: <>Write to <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>, or use the <Link href="/contact">contact page</Link>. How we handle your data is in the <Link href="/privacy">Privacy Policy</Link>.</>,
  },
];

export default function About() {
  return (
    <>
      <StructuredData data={[...siteData, { "@type": "AboutPage", name: "About ManhaTools", url: `${SITE_URL}/about` }]} />
      <SitePage title="Tools that come to your files" intro="Not the other way round. This is how ManhaTools works, and who makes it.">
        <div className="lg:grid lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-24">
          <dl className="mb-14 grid grid-cols-2 gap-x-8 sm:grid-cols-3 lg:mb-0 lg:block">
            {counts.map(({ name, ready }) => (
              <div key={name} className="border-t border-line py-4">
                <dt className="text-sm text-muted">{name} tools</dt>
                <dd className="font-display text-3xl font-semibold">{ready}</dd>
              </div>
            ))}
          </dl>
          <div className="max-w-[68ch] space-y-12 text-[17px] leading-relaxed [&_a]:font-medium [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-2">
            {PARTS.map(({ title, text }) => (
              <section key={title}>
                <h2 className="font-heading text-[22px] font-bold leading-tight tracking-tight">{title}</h2>
                <p className="mt-3 text-muted">{text}</p>
              </section>
            ))}
          </div>
        </div>
      </SitePage>
    </>
  );
}
