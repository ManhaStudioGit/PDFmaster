import { Download, FilePenLine, FolderOpen } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import HomeFooter from "./home/HomeFooter";
import HomeHeader from "./home/HomeHeader";
import OpenFiles from "./home/OpenFiles";
import ToolList from "./home/ToolList";
import costs from "./home/costs.webp";
import cover from "./home/cover.webp";
import notes from "./home/notes.webp";
import plan from "./home/plan.webp";

// Invented sample pages, spread out like a hand of cards.
const FAN: { src: StaticImageData; className: string }[] = [
  { src: notes, className: "max-lg:hidden -rotate-9 translate-y-10" },
  { src: costs, className: "-rotate-7 translate-y-3.5 lg:-rotate-4 lg:translate-y-3" },
  { src: cover, className: "-rotate-1 lg:rotate-2" },
  { src: plan, className: "rotate-6 translate-y-4 lg:rotate-7" },
];

const STEPS = [
  { icon: FolderOpen, title: "Opened here", text: "Your browser reads the file from your device." },
  { icon: FilePenLine, title: "Changed here", text: "The tool runs on the page, not on our server." },
  { icon: Download, title: "Saved here", text: "The new file goes to your downloads." },
];

export default function Home() {
  return (
    <div className="ui bg-page text-[15px] leading-normal text-ink">
      <div className="on-bar overflow-x-clip bg-bar-ink text-white">
        <div className="mx-auto max-w-[1296px] px-4 lg:px-6">
          <HomeHeader />
          <div className="relative h-[500px] pt-6 lg:h-[484px] lg:pt-12">
            <h1 className="max-w-[640px] text-balance font-heading text-[38px] font-extrabold leading-[1.03] tracking-[-0.035em] lg:text-[60px]">
              Work on your PDF without uploading it
            </h1>
            <p className="mt-3.5 max-w-[46ch] text-[17px] text-bar-soft lg:mt-5 lg:text-[19px]">
              Thirteen tools that open, change and save your files inside this browser.
            </p>
            <div className="mt-8 flex justify-center lg:absolute lg:right-2 lg:top-9 lg:mt-0">
              {FAN.map(({ src, className }, index) => (
                <Image
                  key={src.src} src={src} alt="" unoptimized priority
                  className={`h-auto w-[138px] rounded-[3px] shadow-[0_10px_30px_rgb(0_0_0/0.35)] lg:w-[190px] xl:w-[204px] ${index > 0 ? "-ml-7 lg:-ml-24 xl:-ml-[72px]" : ""} ${className}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="relative z-10 mx-auto -mt-[110px] max-w-[1296px] px-4 lg:-mt-[150px] lg:px-6">
        <OpenFiles />
      </div>
      <ToolList />
      <section aria-labelledby="where" className="bg-tint">
        <div className="mx-auto max-w-[1296px] px-4 py-10 lg:px-6 lg:py-[52px]">
          <div className="grid gap-7 lg:grid-cols-[330px_minmax(0,1fr)] lg:items-center lg:gap-14">
            <h2 id="where" className="font-heading text-[28px] font-bold leading-tight tracking-tight lg:text-[32px]">Where your file goes</h2>
            <ul className="grid gap-6 lg:grid-cols-3 lg:gap-8">
              {STEPS.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-4">
                  <span className="grid size-[52px] flex-none place-items-center rounded-[14px] bg-surface text-brand"><Icon aria-hidden className="size-[26px]" /></span>
                  <div>
                    <h3 className="font-heading text-[19px] font-bold">{title}</h3>
                    <p className="mt-1 text-muted">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-8 border-t border-control/40 pt-6 text-muted">
            <strong className="font-semibold text-ink">Free to use.</strong> Most tools have no limit. Edit, Sign, Redact, Protect and PDF to Word share 25 free files, or 50 with a free account.
          </p>
        </div>
      </section>
      <HomeFooter />
    </div>
  );
}
