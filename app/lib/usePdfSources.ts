import { useCallback, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { describeError } from "./pdfErrors";
import { openPdf, renderThumbnail, type PagePreview } from "./pdfjs";

export type PdfSource = { id: string; file: File; pageCount: number; pdf: PDFDocumentProxy };

export const pageId = (sourceId: string, index: number) => `${sourceId}-${index}`;

/**
 * Keeps the files a tool works on open, and draws small pictures of their pages in the background.
 * Pages can be used as soon as `open` finishes, before their pictures are ready.
 * Set `forEditing` to false for tools that only read, which also works with files protected against changes.
 */
export function usePdfSources({ forEditing = true } = {}) {
  const [sources, setSources] = useState<PdfSource[]>([]);
  const [opening, setOpening] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [previews, setPreviews] = useState<Record<string, PagePreview>>({});
  const kept = useRef<PdfSource[]>([]);
  const drawn = useRef(new Set<string>());
  // Goes up when everything is closed, so work that is still running knows to stop.
  const session = useRef(0);
  const nextId = useRef(0);
  const drawing = useRef(Promise.resolve());

  const close = useCallback(() => {
    session.current++;
    kept.current.forEach(({ pdf }) => void pdf.loadingTask.destroy());
  }, []);

  const reset = useCallback(() => {
    close();
    kept.current = [];
    drawn.current.clear();
    setSources([]);
    setPreviews({});
    setOpening(null);
    setErrors([]);
  }, [close]);

  const drawPages = useCallback(({ id, pdf, pageCount }: PdfSource) => {
    const started = session.current;
    drawing.current = drawing.current.then(async () => {
      for (let index = 0; index < pageCount; index++) {
        if (started !== session.current) return;
        const page = pageId(id, index);
        if (drawn.current.has(page)) continue;
        try {
          const preview = await renderThumbnail(pdf, index + 1);
          if (started !== session.current) return;
          drawn.current.add(page);
          setPreviews((prev) => ({ ...prev, [page]: preview }));
        } catch (error) {
          // The page can still be saved. Its tile stays blank.
          if (started === session.current) console.error(error);
        }
      }
    });
  }, []);

  /** Gives null when everything was closed in the meantime. */
  const open = useCallback(async (file: File) => {
    const started = session.current;
    const pdf = await openPdf(file, { forEditing });
    if (started === session.current) return pdf;
    void pdf.loadingTask.destroy();
    return null;
  }, [forEditing]);

  useEffect(() => {
    // Next.js keeps a left page in the background and runs this again when the person comes back.
    // The files were closed to free memory, so they are opened again.
    kept.current.forEach(async (source) => {
      try {
        const pdf = await open(source.file);
        if (!pdf) return;
        const reopened = { ...source, pdf };
        kept.current = kept.current.map((other) => (other.id === source.id ? reopened : other));
        setSources(kept.current);
        drawPages(reopened);
      } catch (error) {
        // The small pictures stay, and saving reads the original file.
        console.error(error);
      }
    });
    return () => {
      close();
      setOpening(null);
    };
  }, [open, close, drawPages]);

  /** Opens the files one by one. A file that can't be opened is explained in `errors` and skipped. */
  const add = useCallback(async (files: File[], notPdfs: File[] = []): Promise<PdfSource[]> => {
    const started = session.current;
    const added: PdfSource[] = [];
    setErrors(notPdfs.map((file) => `${file.name} was not added because it isn't a PDF.`));
    for (const file of files) {
      setOpening(file.name);
      try {
        const pdf = await open(file);
        if (pdf) {
          const source = { id: `file${nextId.current++}`, file, pageCount: pdf.numPages, pdf };
          kept.current = [...kept.current, source];
          setSources(kept.current);
          added.push(source);
          drawPages(source);
        }
      } catch (error) {
        const reason = describeError(error, "This PDF couldn't be opened. Try another copy of the file.");
        if (started === session.current) setErrors((prev) => [...prev, `${file.name} was not added. ${reason}`]);
      }
      if (started !== session.current) return [];
    }
    setOpening(null);
    return added;
  }, [open, drawPages]);

  return { sources, previews, opening, errors, setErrors, add, reset };
}
