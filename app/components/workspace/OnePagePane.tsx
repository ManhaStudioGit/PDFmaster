import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import Button, { IconButton } from "../ui/Button";
import Dialog from "../ui/Dialog";
import Notice from "../ui/Notice";
import PageRail, { PageList, type RailExtras } from "./PageRail";
import Zoom, { FULL_SIZE } from "./Zoom";
import type { OnePdf, PdfPage } from "../../lib/useOnePdf";

type OnePagePaneProps = RailExtras & {
  pdf: OnePdf;
  children: (page: PdfPage, scale: number) => React.ReactNode;
  /** Shows the small pages on the left on large screens. */
  rail?: boolean;
  /** Above the page. */
  bar?: React.ReactNode;
  onKeyDown?: (event: React.KeyboardEvent) => void;
  /** Pressing next to the page. */
  onPressBeside?: () => void;
};

/** One page at a time, as large as fits, with arrows to the others. On phones the settings follow below it. */
export default function OnePagePane({ pdf, children, rail = false, bar, thumbnail, note, onKeyDown, onPressBeside }: OnePagePaneProps) {
  const { pages, view, errors, setErrors } = pdf;
  const { attach, zoom, setZoom, fitOf, scaleOf, ready, position, showPage } = view;
  const [listOpen, setListOpen] = useState(false);
  const page = view.currentPage ?? pages[0];
  return (
    <>
      {rail && <PageRail pdf={pdf} thumbnail={thumbnail} note={note} />}
      <section aria-label="Document" className="flex min-w-0 flex-1 flex-col bg-canvas max-md:flex-none">
        {errors.length > 0 && <div className="flex-none px-4 pt-4 lg:px-7"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        {bar}
        <div
          ref={attach} tabIndex={0} role="region" aria-label="Pages of the document" onKeyDown={onKeyDown}
          className="min-h-0 flex-1 overflow-auto -outline-offset-4! max-md:h-[125vw] max-md:max-h-[75dvh] max-md:flex-none"
        >
          <div
            className="flex min-h-full w-max min-w-full items-center justify-center px-3 py-3 lg:px-8"
            onClick={(event) => event.target === event.currentTarget && onPressBeside?.()}
          >
            {ready && children(page, scaleOf(page))}
          </div>
        </div>
        <div className="flex flex-none flex-wrap items-center justify-center gap-x-4 gap-y-2 px-3 pb-3 pt-1">
          <div role="group" aria-label="Page shown" className="flex items-center gap-1">
            <IconButton label="Previous page" icon={ChevronLeft} disabled={position === 0} onClick={() => showPage(pages[position - 1].id)} />
            <Button kind="quiet" aria-haspopup="dialog" title="Choose a page" className="px-2.5 font-normal!" onClick={() => setListOpen(true)}>
              Page {position + 1} of {pages.length}
            </Button>
            <IconButton label="Next page" icon={ChevronRight} disabled={position === pages.length - 1} onClick={() => showPage(pages[position + 1].id)} />
          </div>
          <div className="max-md:hidden"><Zoom value={zoom} fit={fitOf(page) / FULL_SIZE} onChange={setZoom} /></div>
          <div className="md:hidden"><Zoom small value={zoom} fit={fitOf(page) / FULL_SIZE} onChange={setZoom} /></div>
        </div>
      </section>
      <Dialog title="Pages" shape="sheet" open={listOpen} onClose={() => setListOpen(false)}>
        <PageList pdf={pdf} thumbnail={thumbnail} note={note} className="grid-cols-3 gap-3 sm:grid-cols-5" onShow={() => setListOpen(false)} />
      </Dialog>
    </>
  );
}
