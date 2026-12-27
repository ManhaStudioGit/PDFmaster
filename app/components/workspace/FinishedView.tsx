import { useEffect, useRef } from "react";
import { CircleCheck, Download } from "lucide-react";
import Button, { buttonClass } from "../ui/Button";
import { PagePicture } from "./PageFrame";
import { ActionBar, mainAction } from "./Workspace";
import { count, formatSize } from "../../lib/pageOrder";
import type { PagePreview } from "../../lib/pdfjs";

type FinishedViewProps = {
  url: string;
  fileName: string;
  size: number;
  pageCount: number;
  /** The first pages of the new file, each with its turn in degrees. */
  pages: { preview?: PagePreview; rotation?: number }[];
  onBack: () => void;
  onNewFile: () => void;
};

const FAN = ["z-20", "z-10 rotate-[7deg] translate-y-4 -ml-[14%]", "order-first -rotate-[7deg] translate-y-4 -mr-[14%]"];

export default function FinishedView({ url, fileName, size, pageCount, pages, onBack, onNewFile }: FinishedViewProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row">
        <div aria-hidden className="flex h-52 flex-none justify-center overflow-hidden bg-tint px-6 pt-7 lg:h-auto lg:flex-1 lg:items-center lg:pt-0">
          {pages.slice(0, 3).map(({ preview, rotation = 0 }, index) => (
            <span key={index} className={`w-32 lg:w-[30%] lg:max-w-72 ${FAN[index]}`}>
              <PagePicture preview={preview} rotation={rotation} className="shadow-card" />
            </span>
          ))}
        </div>
        <div className="flex flex-col justify-center gap-6 p-5 lg:w-[560px] lg:p-16">
          <div role="status">
            <p className="flex items-center gap-2 font-semibold text-success"><CircleCheck aria-hidden className="size-5" />Finished</p>
            <h2 ref={heading} tabIndex={-1} className="mt-2 outline-none! font-heading text-[28px] font-bold leading-tight tracking-tight lg:text-[44px]">Your PDF is ready</h2>
            <p className="mt-2 break-words text-muted lg:text-[17px]">{fileName}, {count(pageCount, "page")}, {formatSize(size)}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={url} download={fileName} className={buttonClass("primary", "min-h-14 px-7 text-[17px] max-lg:hidden")}>
              <Download aria-hidden className="size-[18px]" />Download PDF
            </a>
            <Button onClick={onBack} className="min-h-14">Back to pages</Button>
          </div>
          <p className="text-sm text-muted">This file was made on your device and was not uploaded. Download it before you close this tab.</p>
        </div>
      </div>
      <ActionBar name={fileName} detail={formatSize(size)}>
        <Button kind="bar-quiet" onClick={onNewFile} className="min-h-[54px] lg:min-h-12">New file</Button>
        <a href={url} download={fileName} className={buttonClass("bar", `${mainAction} lg:hidden`)}>
          <Download aria-hidden className="size-[18px]" />Download PDF
        </a>
      </ActionBar>
    </>
  );
}
