import { HardDrive } from "lucide-react";
import Breadcrumbs from "../site/Breadcrumbs";
import SiteFooter from "../site/SiteFooter";
import SiteHeader from "../site/SiteHeader";
import Chip from "../ui/Chip";
import FavoriteButton from "../ui/FavoriteButton";
import ToolCard from "../ui/ToolCard";
import ToolIcon from "../ui/ToolIcon";
import { GuideSlot } from "./GuideSlot";
import { UploadPanel, type UploadAreaProps } from "./UploadArea";
import { categoryCrumbs } from "../../lib/categories";
import { findTool, type Tool } from "../../lib/tools";

export type ToolStartProps = {
  tool: Tool;
  intro: string;
  upload: UploadAreaProps;
  steps: { title: string; text: string }[];
  questions: { title: string; text: string }[];
  /** Addresses of tools people often use after this one. */
  next: string[];
  /** Shown above the panel. */
  children?: React.ReactNode;
};

/** The page of a tool before a file is open. */
export default function ToolStart({ tool, intro, upload, steps, questions, next, children }: ToolStartProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader current={tool.category} />
      <Breadcrumbs crumbs={categoryCrumbs(tool.category)} className="page-width pt-4 lg:pt-8" />
      <div className="page-width flex items-center gap-5 pb-10 pt-4 lg:gap-7 lg:pb-14 lg:pt-6">
        <span className="flex max-md:hidden"><ToolIcon icon={tool.icon} material={tool.material} size={72} /></span>
        <span className="flex md:hidden"><ToolIcon icon={tool.icon} material={tool.material} size={56} /></span>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight md:text-[46px] lg:text-[54px]">{tool.name}</h1>
          <p className="mt-2 text-lg leading-snug text-muted">{intro}</p>
        </div>
        <FavoriteButton tool={tool} />
        <Chip kind="success" icon={HardDrive} className="max-md:hidden">On your device</Chip>
      </div>
      {children && <div className="page-width pb-8">{children}</div>}
      <div className="page-width"><UploadPanel art={tool.category === "pdf" ? undefined : <ToolIcon icon={tool.icon} material={tool.material} size={200} />} {...upload} /></div>
      <section aria-label="How it works" className="page-width py-16 lg:py-28">
        <ol className="grid gap-10 md:grid-cols-3 lg:gap-16">
          {steps.map(({ title, text }, index) => (
            <li key={title} className="flex gap-4">
              <span aria-hidden className="w-7 flex-none font-display text-[34px] font-semibold leading-none text-accent">{index + 1}</span>
              <div>
                <h2 className="text-lg font-semibold leading-tight">{title}</h2>
                <p className="mt-2 text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section aria-label="Questions" className="bg-canvas">
        <div className="page-width grid gap-10 py-16 md:grid-cols-3 lg:gap-16 lg:py-24">
          {questions.map(({ title, text }) => (
            <div key={title}>
              <h2 className="text-[19px] font-bold leading-tight tracking-tight">{title}</h2>
              <p className="mt-3 text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>
      <GuideSlot />
      <section aria-labelledby="next" className="page-width flex-1 py-16 lg:py-28">
        <h2 id="next" className="font-display text-[28px] font-semibold leading-tight tracking-tight">Often used next</h2>
        <ul className="mt-8 grid gap-4 md:grid-cols-2 lg:gap-6 xl:grid-cols-4">
          {next.map(findTool).map((other) => <li key={other.href}><ToolCard tool={other} tall /></li>)}
        </ul>
      </section>
      <SiteFooter />
    </div>
  );
}
