import { useCallback, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { PageFrame, PagePicture } from "./PageFrame";
import { renderPage, type PagePreview } from "../../lib/pdfjs";

// Phones refuse to draw canvases much larger than this.
const MAX_PIXELS = 12_000_000;

type PageViewProps = {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  preview?: PagePreview;
  rotation?: number;
  /** Pixels on screen for each PDF point. */
  scale: number;
  label: string;
};

/** A large, sharp page. It is drawn when it comes near the window and shows the small picture until then. */
export default function PageView({ pdf, pageNumber, preview, rotation = 0, scale, label }: PageViewProps) {
  const [near, setNear] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const holder = useRef<HTMLSpanElement>(null);

  const watch = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "200px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const area = preview ? preview.width * preview.height : 0;
  useEffect(() => {
    if (!near || !area || scale <= 0) return;
    let cancelled = false;
    const sharpness = Math.min(scale * window.devicePixelRatio, Math.sqrt(MAX_PIXELS / area));
    // Waits a moment, so zooming through several steps draws only the last one.
    const timer = setTimeout(async () => {
      try {
        const { canvas } = await renderPage(pdf, pageNumber, sharpness);
        if (cancelled) return;
        holder.current?.replaceChildren(canvas);
        setDrawn(true);
      } catch (error) {
        // The small picture stays in place.
        if (!cancelled) console.error(error);
      }
    }, 80);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [near, area, scale, pdf, pageNumber]);

  const sideways = rotation % 180 !== 0;
  const width = preview ? (sideways ? preview.height : preview.width) * scale : 0;

  return (
    <span ref={watch} role="img" aria-label={label} className="relative block flex-none" style={{ width: Math.max(width, 40) }}>
      <PagePicture preview={preview} rotation={rotation} className="shadow-card" />
      <span className={`absolute inset-0 ${near && drawn ? "" : "invisible"}`}>
        <PageFrame size={preview} rotation={rotation}>
          <span ref={holder} className="[&>canvas]:size-full" />
        </PageFrame>
      </span>
    </span>
  );
}
