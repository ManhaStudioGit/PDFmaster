import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useState } from "react";
import { PagePicture } from "../components/workspace/PageFrame";
import { renderPage, type PagePreview } from "../lib/pdfjs";
import type { PdfPage } from "../lib/useOnePdf";
import { useNear } from "../lib/useNear";

type CompressedPageProps = {
  page: PdfPage;
  pdf: PDFDocumentProxy;
  preview?: PagePreview;
  /** Pixels on screen for each point. */
  shownAt: number;
  scale: number;
  quality: number;
};

/** Shows a page exactly as sharp as it will be after compressing. */
export default function CompressedPage({ page, pdf, preview, shownAt, scale, quality }: CompressedPageProps) {
  const [watch, near] = useNear();
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    renderPage(pdf, page.index + 1, scale)
      .then(({ canvas }) => { if (!cancelled) setUrl(canvas.toDataURL("image/jpeg", quality)); })
      // The small picture stays in place.
      .catch((error) => { if (!cancelled) console.error(error); });
    return () => { cancelled = true; };
  }, [near, pdf, page.index, scale, quality]);

  return (
    <div ref={watch} data-page={page.id} role="img" aria-label={`Page ${page.index + 1}`} className="mx-auto flex-none" style={{ width: page.width * shownAt }}>
      <PagePicture preview={near && url ? { ...page, url } : preview} size={page} className="shadow-card" />
    </div>
  );
}
