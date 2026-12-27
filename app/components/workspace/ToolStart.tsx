import { HardDrive } from "lucide-react";
import SiteFooter from "../site/SiteFooter";
import SiteHeader from "../site/SiteHeader";
import Chip from "../ui/Chip";
import FavoriteButton from "../ui/FavoriteButton";
import ToolCard from "../ui/ToolCard";
import ToolIcon from "../ui/ToolIcon";
import { UploadPanel, type UploadAreaProps } from "./UploadArea";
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
      <div className="page-width flex items-center gap-4 py-6 lg:gap-5 lg:pb-8 lg:pt-9">
        <span className="flex max-md:hidden"><ToolIcon icon={tool.icon} material={tool.material} size={72} /></span>
        <span className="flex md:hidden"><ToolIcon icon={tool.icon} material={tool.material} size={56} /></span>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight md:text-[46px] lg:text-[54px]">{tool.name}</h1>
          <p className="mt-1 text-lg leading-snug text-muted">{intro}</p>
        </div>
        <FavoriteButton tool={tool} />
        <Chip kind="success" icon={HardDrive} className="max-md:hidden">On your device</Chip>
      </div>
      {children && <div className="page-width pb-5">{children}</div>}
      <div className="page-width"><UploadPanel art={tool.category === "pdf" ? undefined : <ToolIcon icon={tool.icon} material={tool.material} size={200} />} {...upload} /></div>
      <section aria-label="How it works" className="page-width py-10 lg:py-14">
        <ol className="grid gap-6 md:grid-cols-3 lg:gap-8">
          {steps.map(({ title, text }, index) => (
            <li key={title} className="flex gap-4">
              <span aria-hidden className="w-7 flex-none font-display text-[34px] font-semibold leading-none text-accent">{index + 1}</span>
              <div>
                <h2 className="text-lg font-semibold leading-tight">{title}</h2>
                <p className="mt-0.5 text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section aria-label="Questions" className="bg-canvas">
        <div className="page-width grid gap-7 py-10 md:grid-cols-3 lg:py-14">
          {questions.map(({ title, text }) => (
            <div key={title}>
              <h2 className="text-[19px] font-bold leading-tight tracking-tight">{title}</h2>
              <p className="mt-2 text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>
      <section aria-labelledby="next" className="page-width flex-1 py-10 lg:py-14">
        <h2 id="next" className="font-display text-[28px] font-semibold leading-tight tracking-tight">Often used next</h2>
        <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {next.map(findTool).map((other) => <li key={other.href}><ToolCard tool={other} iconSize={40} /></li>)}
        </ul>
      </section>
      <SiteFooter />
    </div>
  );
}
