import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useState } from "react";
import { IconButton } from "../ui/Button";
import Dialog from "../ui/Dialog";
import PageView from "./PageView";
import Zoom, { FULL_SIZE } from "./Zoom";
import type { PagePreview } from "../../lib/pdfjs";
import { useSize } from "../../lib/useSize";

export type ViewedPage = { id: string; pdf: PDFDocumentProxy; pageNumber: number; preview?: PagePreview; rotation?: number };

/** One page, as large as the window allows. `children` are buttons that act on it. */
export default function PageViewer({ pages, viewedId, onView, corner, children }: {
  pages: ViewedPage[];
  /** Null while closed. */
  viewedId: string | null;
  onView: (id: string | null) => void;
  /** Drawn over the bottom left of the page area. */
  corner?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const [zoom, setZoom] = useState<number | null>(null);
  const [stageRef, stage] = useSize<HTMLDivElement>();
  const position = pages.findIndex((page) => page.id === viewedId);
  const page = pages[position];
  const close = () => {
    setZoom(null);
    onView(null);
  };

  const { preview, rotation = 0 } = page ?? {};
  const [width, height] = preview ? (rotation % 180 ? [preview.height, preview.width] : [preview.width, preview.height]) : [0, 0];
  const fit = width && stage.width ? Math.max(0.1, Math.min((stage.width - 32) / width, (stage.height - 32) / height)) : 0;

  return (
    <Dialog title={`Page ${position + 1} of ${pages.length}`} shape="full" open={Boolean(page)} onClose={close}>
      {page && (
        <>
          <div className="relative flex min-h-0 flex-1 flex-col">
            <div ref={stageRef} tabIndex={0} role="region" aria-label="Page preview" className="min-h-0 flex-1 overflow-auto bg-canvas -outline-offset-4!">
              <div className="flex min-h-full w-max min-w-full items-center justify-center p-4">
                <PageView
                  key={page.id} pdf={page.pdf} pageNumber={page.pageNumber} preview={preview} rotation={rotation}
                  scale={zoom === null ? fit : zoom * FULL_SIZE} label={`Page ${position + 1}`}
                />
              </div>
            </div>
            {corner && <div className="pointer-events-none absolute bottom-4 left-4">{corner}</div>}
          </div>
          <div className="flex flex-none flex-wrap items-center justify-center gap-2 border-t border-line px-3 py-3 md:justify-between md:px-5">
            <div className="flex">
              <IconButton label="Previous page" icon={ChevronLeft} disabled={position === 0} onClick={() => onView(pages[position - 1].id)} />
              <IconButton label="Next page" icon={ChevronRight} disabled={position === pages.length - 1} onClick={() => onView(pages[position + 1].id)} />
            </div>
            <Zoom value={zoom} fit={fit / FULL_SIZE} onChange={setZoom} />
            <div className="flex gap-2">{children}</div>
          </div>
        </>
      )}
    </Dialog>
  );
}
