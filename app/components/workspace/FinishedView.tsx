import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, CircleCheck, Download } from "lucide-react";
import Button, { buttonClass } from "../ui/Button";
import ToolIcon from "../ui/ToolIcon";
import { PagePicture } from "./PageFrame";
import { ActionBar, mainAction } from "./Workspace";
import { handFiles } from "../../lib/handedFiles";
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

const FAN = ["z-20", "z-10 rotate-[7deg] translate-y-4 -ml-[14%]", "order-first -rotate-[7deg] translate-y-4 -mr-[14%]"];
const NEXT_TOOLS = ["/sign-pdf", "/compress", "/protect-pdf"].map(findTool);

export default function FinishedView({ tool, url, blob, fileName, contents, kind = "PDF", pages, children, backLabel = "Back to pages", onBack, onNewFile }: FinishedViewProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const size = formatSize(blob.size);
  // Only a PDF can go on to another tool.
  const nextTools = blob.type === "application/pdf" ? NEXT_TOOLS.filter((next) => next !== tool) : [];

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row">
        <div aria-hidden className="flex h-52 flex-none justify-center overflow-hidden bg-tint px-6 pt-7 lg:h-auto lg:flex-1 lg:items-center lg:pt-0">
          {pages.length === 0 && <span className="self-center pb-7 lg:pb-0"><ToolIcon name={tool.icon} size={140} /></span>}
          {pages.slice(0, 3).map(({ preview, rotation = 0, overlay }, index) => (
            <span key={index} className={`relative w-32 lg:w-[30%] lg:max-w-72 ${FAN[index]}`}>
              <PagePicture preview={preview} rotation={rotation} className="shadow-card" />
              {overlay}
            </span>
          ))}
        </div>
        <div className="flex flex-col gap-6 p-5 lg:w-[560px] lg:overflow-y-auto lg:px-14 lg:py-10">
          <div role="status" className="lg:mt-auto">
            <p className="flex items-center gap-2 font-semibold text-success"><CircleCheck aria-hidden className="size-5" />Finished</p>
            <h2 ref={heading} tabIndex={-1} className="mt-2 font-heading text-[28px] font-bold leading-tight tracking-tight outline-none! lg:text-[44px]">Your {kind} is ready</h2>
            <p className="mt-2 break-words text-muted lg:text-[17px]">{fileName}, {contents}, {size}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={url} download={fileName} className={buttonClass("primary", "min-h-14 px-7 text-[17px] max-lg:hidden")}>
              <Download aria-hidden className="size-[18px]" />Download {kind}
            </a>
            <Button onClick={onBack} className="min-h-14">{backLabel}</Button>
          </div>
          {children}
          <div className="lg:mb-auto">
            {nextTools.length > 0 && <h3 className="mb-2.5 font-semibold">Keep working on this file</h3>}
            <ul className="flex flex-col gap-2">
              {nextTools.map((next) => (
                <li key={next.href}>
                  <Link
                    href={next.href} onClick={() => handFiles([new File([blob], fileName, { type: blob.type })])}
                    className="flex items-center gap-3.5 rounded-xl border border-line bg-surface px-3 py-2.5 hover:border-brand"
                  >
                    <ToolIcon name={next.icon} size={36} />
                    <span className="flex-1">
                      <span className="block font-semibold">{next.name}</span>
                      <span className="block text-sm text-muted">{next.description}</span>
                    </span>
                    <ArrowRight aria-hidden className="size-5 text-brand" />
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-muted">This file was made on your device and was not uploaded. Download it before you close this tab.</p>
          </div>
        </div>
      </div>
      <ActionBar name={fileName} detail={size}>
        <Button kind="bar-quiet" onClick={onNewFile} className="min-h-[54px] lg:min-h-12">New file</Button>
        <a href={url} download={fileName} className={buttonClass("bar", `${mainAction} lg:hidden`)}>
          <Download aria-hidden className="size-[18px]" />Download {kind}
        </a>
      </ActionBar>
    </>
  );
}
