import { useCallback, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { describeError } from "./pdfErrors";
import { openPdf, renderThumbnail, type PagePreview } from "./pdfjs";

export type PdfSource = { id: string; file: File; pageCount: number; pdf: PDFDocumentProxy };

export const pageId = (sourceId: string, index: number) => `${sourceId}-${index}`;

/**
 * Keeps the files a tool works on open, and draws small pictures of their pages in the background.
 * Pages can be used as soon as `open` finishes, before their pictures are ready.
 */
export function usePdfSources() {
  const [sources, setSources] = useState<PdfSource[]>([]);
  const [opening, setOpening] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [previews, setPreviews] = useState<Record<string, PagePreview>>({});
  const opened = useRef<PDFDocumentProxy[]>([]);
  // Goes up when everything is closed, so work that is still running knows to stop.
  const session = useRef(0);
  const nextId = useRef(0);
  const drawing = useRef(Promise.resolve());

  const close = useCallback(() => {
    session.current++;
    opened.current.forEach((pdf) => void pdf.loadingTask.destroy());
    opened.current = [];
  }, []);

  const reset = useCallback(() => {
    close();
    setSources([]);
    setPreviews({});
    setOpening(null);
    setErrors([]);
  }, [close]);

  useEffect(() => close, [close]);

  /** Gives null when everything was closed in the meantime. */
  const open = useCallback(async (file: File): Promise<PdfSource | null> => {
    const started = session.current;
    const pdf = await openPdf(file, { forEditing: true });
    if (started !== session.current) {
      void pdf.loadingTask.destroy();
      return null;
    }
    opened.current.push(pdf);
    const source = { id: `file${nextId.current++}`, file, pageCount: pdf.numPages, pdf };
    setSources((prev) => [...prev, source]);

    drawing.current = drawing.current.then(async () => {
      for (let index = 0; index < pdf.numPages; index++) {
        if (started !== session.current) return;
        try {
          const preview = await renderThumbnail(pdf, index + 1);
          if (started === session.current) setPreviews((prev) => ({ ...prev, [pageId(source.id, index)]: preview }));
        } catch (error) {
          // The page can still be saved. Its tile stays blank.
          if (started === session.current) console.error(error);
        }
      }
    });
    return source;
  }, []);

  /** Opens the files one by one. A file that can't be opened is explained in `errors` and skipped. */
  const add = useCallback(async (files: File[], notPdfs: File[] = []): Promise<PdfSource[]> => {
    const started = session.current;
    const added: PdfSource[] = [];
    setErrors(notPdfs.map((file) => `${file.name} was not added because it isn't a PDF.`));
    for (const file of files) {
      setOpening(file.name);
      try {
        const source = await open(file);
        if (source) added.push(source);
      } catch (error) {
        const reason = describeError(error, "This PDF couldn't be opened. Try another copy of the file.");
        if (started === session.current) setErrors((prev) => [...prev, `${file.name} was not added. ${reason}`]);
      }
      if (started !== session.current) return [];
    }
    setOpening(null);
    return added;
  }, [open]);

  return { sources, previews, opening, errors, setErrors, add, reset };
}
