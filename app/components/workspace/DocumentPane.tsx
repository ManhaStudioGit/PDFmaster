import { LayoutGrid } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useState } from "react";
import Button from "../ui/Button";
import Dialog from "../ui/Dialog";
import Notice from "../ui/Notice";
import PageGrid from "./PageGrid";
import PageView from "./PageView";
import { CanvasBar, HistoryButtons, type History } from "./Workspace";
import Zoom, { FULL_SIZE } from "./Zoom";
import type { PagePreview } from "../../lib/pdfjs";
import type { OnePdf, PdfPage } from "../../lib/useOnePdf";

type DocumentPaneProps = {
  pdf: OnePdf;
  /** Draws one large page. */
  renderPage: (page: PdfPage, scale: number) => React.ReactNode;
  /** Drawn on top of the small page. */
  thumbnail?: (page: PdfPage) => React.ReactNode;
  /** Added to the number of a small page, such as "2 areas". */
  note?: (page: PdfPage) => string;
  history?: History;
  /** Controls above the document on large screens. */
  bar?: React.ReactNode;
  onKeyDown?: (event: React.KeyboardEvent) => void;
  /** Pressing next to the pages. */
  onPressBeside?: () => void;
};

/** All pages below each other, with small pages on the left to jump to one. */
export default function DocumentPane({ pdf, renderPage, thumbnail, note, history, bar, onKeyDown, onPressBeside }: DocumentPaneProps) {
  const { pages, previews, view, errors, setErrors } = pdf;
  const [listOpen, setListOpen] = useState(false);
  const { attach, followScroll, showPage, zoom, setZoom, fitOf, scaleOf, ready, position, currentPage: current } = view;
  const currentId = current?.id;

  useEffect(() => {
    document.querySelector(`[data-rail] [data-page-id="${currentId}"]`)?.scrollIntoView({ block: "nearest" });
  }, [currentId]);

  const zoomButtons = (small: boolean) => <Zoom small={small} value={zoom} fit={current ? fitOf(current) / FULL_SIZE : 1} onChange={setZoom} />;
  const grid = (className: string) => (
    <PageGrid
      label="Pages" className={className}
      pages={pages.map((page) => {
        const extra = note?.(page);
        return {
          id: page.id,
          preview: previews[page.id] ?? { width: page.width, height: page.height, url: "" },
          current: page.id === currentId,
          overlay: thumbnail?.(page),
          label: `${page.index + 1}${extra ? ` ${extra}` : ""}. Show page`,
          caption: <>{page.index + 1}{" "}{extra && <span className="font-normal text-muted">{extra}</span>}</>,
        };
      })}
      onToggle={(id) => { setListOpen(false); showPage(id); }}
    />
  );

  return (
    <>
      <aside aria-label="Pages" data-rail className="hidden w-44 flex-none overflow-y-auto border-r border-line bg-surface px-6 py-4 lg:block">
        {grid("grid-cols-1 gap-3")}
      </aside>
      <section aria-label="Document" className="relative flex min-w-0 flex-1 flex-col bg-canvas">
        <div className="max-lg:hidden">
          <CanvasBar>
            {bar ?? <span className="font-semibold">Page {position + 1} of {pages.length}</span>}
            <span className="flex-1" />
            {history && <HistoryButtons history={history} />}
            {zoomButtons(false)}
          </CanvasBar>
        </div>
        {errors.length > 0 && <div className="p-3 lg:px-6 lg:pt-0"><Notice messages={errors} onClose={() => setErrors([])} /></div>}
        <div
          ref={attach} tabIndex={0} role="region" aria-label="Pages of the document" onScroll={followScroll} onKeyDown={onKeyDown}
          className="min-h-0 flex-1 overflow-auto -outline-offset-4!"
        >
          <div
            className="flex w-max min-w-full flex-col gap-7 px-3 pb-24 pt-3 lg:px-8 lg:pt-1"
            onClick={(event) => event.target === event.currentTarget && onPressBeside?.()}
          >
            {ready && pages.map((page) => <div key={page.id} className="contents">{renderPage(page, scaleOf(page))}</div>)}
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-between lg:hidden">
          <Button icon={LayoutGrid} aria-haspopup="dialog" onClick={() => setListOpen(true)} className="pointer-events-auto border-line! px-3.5">
            <span className="sr-only">Pages: </span>{position + 1} of {pages.length}
          </Button>
          <div className="pointer-events-auto">{zoomButtons(true)}</div>
        </div>
      </section>
      <Dialog title="Pages" shape="sheet" open={listOpen} onClose={() => setListOpen(false)}>
        {grid("grid-cols-3 gap-3 sm:grid-cols-5")}
      </Dialog>
    </>
  );
}

/** A large page with something on top of it. */
export function DocumentPage({ page, scale, pdf, preview, children }: {
  page: PdfPage;
  scale: number;
  pdf: PDFDocumentProxy;
  preview?: PagePreview;
  children?: React.ReactNode;
}) {
  return (
    <div data-page={page.id} className="relative mx-auto flex-none select-none overflow-hidden" style={{ width: page.width * scale, height: page.height * scale }}>
      <PageView pdf={pdf} pageNumber={page.index + 1} preview={preview} size={page} scale={scale} label={`Page ${page.index + 1}`} />
      {children}
    </div>
  );
}
