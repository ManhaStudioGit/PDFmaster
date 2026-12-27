import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useRef, useState } from "react";
import { pdfBlob } from "../lib/browser";
import { compressPdf, pagesToPictures, type CompressOptions } from "../lib/pagePictures";
import { openPdf } from "../lib/pdfjs";

export type Level = "best" | "balanced" | "smallest";
export const LEVELS: Level[] = ["best", "balanced", "smallest"];

const KEEP_TEXT: Record<Level, Omit<CompressOptions, "gray">> = {
  best: { sharpness: 200, quality: 0.85 },
  balanced: { sharpness: 130, quality: 0.7 },
  smallest: { sharpness: 84, quality: 0.5 },
};
const WHOLE_PAGES: typeof KEEP_TEXT = {
  best: { sharpness: 108, quality: 0.8 },
  balanced: { sharpness: 72, quality: 0.6 },
  smallest: { sharpness: 50, quality: 0.4 },
};

/** `bytes` is null when the file couldn't be made this way. */
export type SmallFile = { bytes: Uint8Array | null; leftAlone: number };

const nameOf = (level: Level, gray: boolean, flat: boolean) => `${level} ${gray} ${flat}`;

/** Really makes the file at every level, so the sizes people choose from are the true ones. */
export function useSmallFiles(file: File | undefined, chosen: Level, { gray, flat }: { gray: boolean; flat: boolean }) {
  const [made, setMade] = useState<{ file?: File; files: Record<string, SmallFile> }>({ files: {} });
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const files = made.file === file ? made.files : {};
  // The chosen level goes first. Choosing another one later doesn't start the work again.
  const latest = useRef({ files, chosen });
  useEffect(() => { latest.current = { files, chosen }; });

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    const run = async () => {
      const { files: known, chosen: first } = latest.current;
      const order = [first, ...LEVELS.filter((level) => level !== first)];
      for (const level of order.filter((next) => !known[nameOf(next, gray, flat)])) {
        const make = flat ? pagesToPictures : compressPdf;
        const options = { ...(flat ? WHOLE_PAGES : KEEP_TEXT)[level], gray };
        let result: SmallFile = { bytes: null, leftAlone: 0 };
        try {
          result = await make(file, options, (done, total) => {
            if (cancelled) throw new Error("No longer needed");
            setProgress({ done, total });
          });
        } catch (error) {
          if (!cancelled) console.error(error);
        }
        if (cancelled) return;
        setMade((prev) => ({ file, files: { ...(prev.file === file ? prev.files : {}), [nameOf(level, gray, flat)]: result } }));
      }
      setProgress(null);
    };
    void run();
    return () => { cancelled = true; };
  }, [file, gray, flat]);

  /** Undefined while it is still being made. */
  const fileAt = (level: Level) => files[nameOf(level, gray, flat)] as SmallFile | undefined;
  return { fileAt, progress };
}

/** Opens the new file, to show its pages as they really are. */
export function useOpenBytes(bytes: Uint8Array | null | undefined) {
  const [opened, setOpened] = useState<{ bytes: Uint8Array; pdf: PDFDocumentProxy } | null>(null);
  useEffect(() => {
    if (!bytes) return;
    let cancelled = false;
    let pdf: PDFDocumentProxy | undefined;
    openPdf(new File([pdfBlob(bytes)], "new.pdf")).then((next) => {
      pdf = next;
      if (cancelled) void next.loadingTask.destroy();
      else setOpened({ bytes, pdf: next });
    }).catch((error) => console.error(error));
    return () => {
      cancelled = true;
      void pdf?.loadingTask.destroy();
    };
  }, [bytes]);
  return opened && opened.bytes === bytes ? opened.pdf : null;
}
