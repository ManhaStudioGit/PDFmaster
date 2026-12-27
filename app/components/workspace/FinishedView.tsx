import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, ChartNoAxesColumn, Check, Download, HardDrive, Plus, Undo2 } from "lucide-react";
import SiteFooter from "../site/SiteFooter";
import SiteHeader from "../site/SiteHeader";
import Button, { buttonClass } from "../ui/Button";
import ToolIcon from "../ui/ToolIcon";
import { useUsage } from "../UsageProvider";
import { PagePicture } from "./PageFrame";
import { handFiles } from "../../lib/handedFiles";
import { countUse } from "../../lib/useActivity";
import { formatSize } from "../../lib/pageOrder";
import type { PagePreview } from "../../lib/pdfjs";
import { findTool, type Tool } from "../../lib/tools";

type FinishedViewProps = {
  tool: Tool;
  url: string;
  blob: Blob;
  fileName: string;
  /** What is in the file, for example "3 pages". */
  contents: string;
  /** What kind of file it is. */
  kind?: string;
  /** The first pages of the new file, each with its turn in degrees. */
  pages: { preview?: PagePreview; rotation?: number; overlay?: React.ReactNode }[];
  /** Something to know about the finished file. */
  children?: React.ReactNode;
  backLabel?: string;
  onBack: () => void;
  onNewFile: () => void;
};

const NEXT_TOOLS = ["/compress", "/sign-pdf", "/page-numbers", "/protect-pdf", "/rotate"].map(findTool);
const large = "min-h-[52px] px-6 max-sm:w-full";

/** Files that were already sent to the downloads, so coming back to the page doesn't send them again. */
const sent = new WeakSet<Blob>();

function FreeFiles() {
  const { remaining, limit, isSignedIn } = useUsage();
  return (
    <p className="flex flex-1 items-start gap-3">
      <ChartNoAxesColumn aria-hidden className="size-[22px] flex-none text-accent" />
      <span><strong className="font-semibold">{remaining} of {limit} free files left.</strong>{!isSignedIn && " A free account gives you 50."}</span>
    </p>
  );
}

/** Saves the new file to the downloads and offers what can be done next. */
export default function FinishedView({ tool, url, blob, fileName, contents, kind = "PDF", pages, children, backLabel = "Back to the pages", onBack, onNewFile }: FinishedViewProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const download = useRef<HTMLAnchorElement>(null);
  const { owner } = useUsage();
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
    if (sent.has(blob)) return;
    sent.add(blob);
    download.current?.click();
    countUse(owner, tool.href);
  }, [blob, owner, tool.href]);
  // Only a PDF can go on to another tool.
  const nextTools = blob.type === "application/pdf" ? NEXT_TOOLS.filter((next) => next !== tool).slice(0, 4) : [];
  const first = pages[0];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader current={tool.category} />
      <div className="page-width flex-1 pb-12 pt-6 lg:pb-16 lg:pt-14">
        <div className="flex flex-col items-center gap-7 max-md:text-center md:flex-row md:gap-12 lg:gap-[68px]">
          <div aria-hidden className="relative mr-7 mt-6 w-[136px] flex-none max-md:mr-0 md:w-[204px] lg:w-[210px]">
            {first ? (
              <>
                <span className="absolute inset-0 -translate-y-6 translate-x-7 bg-white shadow-card max-md:-translate-y-4 max-md:translate-x-4" />
                <span className="absolute inset-0 -translate-y-3 translate-x-3.5 bg-white shadow-card max-md:-translate-y-2 max-md:translate-x-2" />
                <PagePicture preview={first.preview} rotation={first.rotation} className="shadow-card" />
                {first.overlay}
              </>
            ) : <ToolIcon icon={tool.icon} material={tool.material} size={136} />}
            <span className="absolute -bottom-3 -right-9 grid size-[72px] place-items-center rounded-full border-5 border-page bg-brand text-on-brand max-md:-right-7 max-md:size-14">
              <Check strokeWidth={3} className="size-8 max-md:size-6" />
            </span>
          </div>
          <div className="min-w-0 flex-1 max-md:w-full">
            <div role="status">
              <h1 ref={heading} tabIndex={-1} className="text-balance font-display text-[32px] font-semibold leading-tight tracking-tight outline-none! md:text-[42px] lg:text-[56px]">Your {kind} is saved</h1>
              <p className="mt-3 text-lg font-semibold [overflow-wrap:anywhere]">{fileName}</p>
              <p className="text-lg text-muted">{contents}, {formatSize(blob.size)}, sent to your downloads</p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <a ref={download} href={url} download={fileName} className={buttonClass("primary", large)}><Download aria-hidden className="size-[18px]" />Save again</a>
              <Button icon={Undo2} onClick={onBack} className={large}>{backLabel}</Button>
              <Button icon={Plus} onClick={onNewFile} className={large}>Start a new one</Button>
            </div>
          </div>
        </div>
        {children && <div className="mt-8 flex max-w-[70ch] flex-col gap-4">{children}</div>}
        <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-line bg-surface px-5 py-[18px] md:flex-row lg:mt-12">
          <p className="flex flex-1 items-start gap-3">
            <HardDrive aria-hidden className="size-[22px] flex-none text-success" />
            The file never left this device. When you close the page, it is gone from the tool.
          </p>
          {tool.limited && <FreeFiles />}
        </div>
        {nextTools.length > 0 && (
          <section aria-labelledby="go-on" className="mt-10 lg:mt-12">
            <h2 id="go-on" className="font-display text-[28px] font-semibold leading-tight tracking-tight">Go on with this file</h2>
            <p className="mt-1 text-muted">It opens in the next tool. You do not have to choose it again.</p>
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {nextTools.map((next) => (
                <li key={next.href}>
                  <Link
                    href={next.href} onClick={() => handFiles([new File([blob], fileName, { type: blob.type })])}
                    className="flex h-full items-center gap-3.5 rounded-[14px] border border-line bg-surface px-4 py-3 hover:border-brand hover:shadow-card"
                  >
                    <ToolIcon icon={next.icon} material={next.material} size={40} />
                    <span className="flex-1">
                      <span className="block font-semibold leading-tight">{next.name}</span>
                      <span className="mt-0.5 block text-sm text-muted">{next.description}</span>
                    </span>
                    <ArrowRight aria-hidden className="size-5" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}
