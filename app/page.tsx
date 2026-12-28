import { Check, Download, FolderOpen, HardDrive, MessageCircleQuestionMark, Scissors } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import Magnet from "./components/site/Magnet";
import SiteFooter from "./components/site/SiteFooter";
import SiteHeader from "./components/site/SiteHeader";
import StructuredData from "./components/site/StructuredData";
import { buttonClass } from "./components/ui/Button";
import Chip from "./components/ui/Chip";
import ToolCard from "./components/ui/ToolCard";
import OpenFiles from "./home/OpenFiles";
import { siteData } from "./lib/structuredData";
import { ALL_TOOLS, findTool } from "./lib/tools";
import cover from "./samples/cover.webp";
import plan from "./samples/plan.webp";
import schedule from "./samples/schedule.webp";
import studio from "./samples/studio.webp";

const POPULAR = ["/merge", "/compress", "/sign-pdf", "/pdf-to-word", "/compress-images", "/trim-video", "/video-to-mp3", "/document-ocr"].map(findTool);

// Invented sample pages.
const SAMPLE = [{ src: cover }, { src: plan, chosen: true }, { src: studio, chosen: true }, { src: schedule }];

const WAYS = [
  {
    icon: HardDrive, title: "Stays on your device", kind: "success", label: "Every tool today",
    text: "The tool runs in your browser. The file is not uploaded.",
  },
  {
    icon: MessageCircleQuestionMark, title: "Asks you first", kind: "warning", label: "AI tools, coming soon",
    text: "Some AI tools will need a server. You will see what is sent, and you decide.",
  },
] as const;

const TINTS = { success: "bg-success-tint text-success", warning: "bg-warning-tint text-warning" };
const large = "min-h-[54px] px-6 text-lg";

export default function Home() {
  return (
    <>
      <StructuredData data={siteData} />
      <SiteHeader />
      <div className="page-width flex flex-col items-start gap-12 pb-16 pt-12 md:pb-20 md:pt-16 lg:flex-row lg:items-center lg:justify-between lg:gap-16 lg:pb-28 lg:pt-20">
        <div className="flex-1">
          <h1 className="font-display text-[43px] font-semibold leading-[1.08] tracking-[-0.03em] md:text-[64px] lg:text-[60px] xl:text-[74px]">All your tools.<br />One platform.</h1>
          <p className="mt-6 max-w-[40ch] text-balance text-lg text-muted md:text-xl">
            {ALL_TOOLS.length} tools for PDFs, pictures, video, sound and documents. They run inside your browser, so your files stay with you.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <a href="#open" className={buttonClass("primary", large)}><FolderOpen aria-hidden className="size-[18px]" />Open a file</a>
            <Link href="/tools" className={buttonClass("secondary", large)}>See all tools</Link>
          </div>
        </div>
        <div className="flex w-full justify-center lg:w-[42%] lg:flex-none lg:justify-end"><Magnet /></div>
      </div>

      <OpenFiles />

      <section aria-labelledby="popular" className="page-width pt-20 lg:pt-32">
        <div className="mb-8 flex items-end lg:mb-12 justify-between gap-4">
          <h2 id="popular" className="section-title">Popular tools</h2>
          <Link href="/tools" className="flex min-h-11 items-center font-semibold text-accent underline underline-offset-2">See all tools</Link>
        </div>
        <ul className="grid gap-4 md:grid-cols-2 lg:gap-6 xl:grid-cols-4">
          {POPULAR.map((tool) => <li key={tool.href}><ToolCard tool={tool} tall /></li>)}
        </ul>
      </section>

      <section aria-labelledby="result" className="page-width flex flex-col gap-10 pt-20 lg:flex-row lg:items-center lg:gap-20 lg:pt-36">
        <div className="flex-1">
          <h2 id="result" className="section-title">See the result before you save</h2>
          <p className="mb-8 mt-5 max-w-[44ch] text-lg text-muted">Real pages, not a list of file names. Move them, turn them, leave some out. Your original file does not change.</p>
          <Link href="/split" className={buttonClass("secondary", "min-h-[50px] px-6 text-base")}><Scissors aria-hidden className="size-[18px]" />Try Split PDF</Link>
        </div>
        <div aria-hidden className="overflow-hidden rounded-[18px] bg-canvas lg:flex-none">
          <div className="flex justify-center gap-3 p-[18px] md:gap-3.5 md:p-[26px]">
            {SAMPLE.map(({ src, chosen }, index) => (
              <span
                key={src.src}
                className={`relative rounded-[10px] border-2 p-2 shadow-card ${index > 1 ? "max-md:hidden" : ""} ${chosen ? "border-brand bg-tint" : "border-transparent bg-surface"}`}
              >
                <Image src={src} alt="" unoptimized className="h-auto w-[126px] rounded-[3px] md:w-[134px] lg:w-[108px] xl:w-[122px]" />
                {chosen && <span className="absolute right-0 top-0 grid size-9 place-items-center rounded-bl-xl rounded-tr-[7px] bg-brand text-on-brand"><Check className="size-[18px]" strokeWidth={3} /></span>}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-3 bg-bar px-3.5 py-3.5 text-white md:px-5">
            <span className="flex-1">
              <span className="block font-semibold">2 pages selected</span>
              <span className="block text-sm text-bar-soft">From an 8-page PDF</span>
            </span>
            <span className="flex h-11 items-center gap-2 rounded-[10px] bg-bar-brand px-4 font-semibold text-on-bar-brand"><Download className="size-[18px]" />Save PDF</span>
          </div>
        </div>
      </section>

      <section aria-labelledby="where" className="mt-20 bg-canvas lg:mt-36">
        <div className="page-width flex flex-col gap-10 py-16 lg:flex-row lg:items-center lg:gap-20 lg:py-28">
          <div className="lg:w-[330px] lg:flex-none">
            <h2 id="where" className="section-title">You always know where your file goes</h2>
            <p className="mt-4 text-lg text-muted">Every tool says it before you choose a file.</p>
          </div>
          <ul className="grid flex-1 gap-5 md:grid-cols-2 lg:gap-6">
            {WAYS.map(({ icon: Icon, title, text, kind, label }) => (
              <li key={title} className="flex flex-col items-start gap-6 rounded-[20px] bg-surface p-7 lg:p-9">
                <span className={`grid size-12 flex-none place-items-center rounded-xl ${TINTS[kind]}`}><Icon aria-hidden className="size-6" /></span>
                <div>
                  <h3 className="font-heading text-xl font-bold leading-tight tracking-tight">{title}</h3>
                  <p className="mb-5 mt-2.5 text-muted">{text}</p>
                  <Chip kind={kind}>{label}</Chip>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="start" className="page-width flex flex-col items-start gap-8 py-20 md:flex-row md:items-center lg:py-32">
        <div className="flex-1">
          <h2 id="start" className="section-title">Start without an account</h2>
          <p className="mt-4 max-w-[60ch] text-[17px] text-muted">
            Most tools have no limit. Edit, Sign, Redact, Protect and PDF to Word share 25 free files, or 50 with a free account.
          </p>
        </div>
        <Link href="/tools" className={buttonClass("primary", "min-h-[52px] px-6 text-[17px]")}>Choose a tool</Link>
      </section>
      <SiteFooter />
    </>
  );
}
