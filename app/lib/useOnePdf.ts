import { useState } from "react";
import { useHandedFiles } from "./handedFiles";
import { withoutExtension } from "./pageOrder";
import { describeError } from "./pdfErrors";
import { pageSizes } from "./pdfjs";
import { useDocumentView } from "./useDocumentView";
import { pageId, usePdfSources } from "./usePdfSources";
import { useSavedFile } from "./useSavedFile";

export type PdfPage = { id: string; index: number; width: number; height: number };

type Options = {
  /** Added to the original name to suggest one for the new file. */
  suffix: string;
  /** False for tools that only read the file. */
  forEditing?: boolean;
  /** Fits whole pages in the window at first, instead of their width. */
  wholePages?: boolean;
  sideBySide?: boolean;
  onOpen?: (pages: PdfPage[], fileId: string) => void;
  /** Clears what the tool itself remembers about the file. */
  onClose?: () => void;
};

/** What every tool for a single PDF needs: opening it, showing its pages, and saving the result. */
export function useOnePdf({ suffix, forEditing, wholePages, sideBySide, onOpen, onClose }: Options) {
  const { sources, previews, opening, errors, setErrors, add, reset } = usePdfSources({ forEditing });
  const [pages, setPages] = useState<PdfPage[]>([]);
  const [name, setName] = useState("");
  const saved = useSavedFile(setErrors);
  const view = useDocumentView(pages, { wholePages, sideBySide });

  const close = () => {
    reset();
    setPages([]);
    saved.clear();
    onClose?.();
  };

  const open = async (files: File[], notPdfs: File[] = []) => {
    close();
    const [source] = await add(files, notPdfs);
    if (!source) return;
    try {
      const sizes = await pageSizes(source.pdf);
      const opened = sizes.map((size, index) => ({ ...size, index, id: pageId(source.id, index) }));
      onOpen?.(opened, source.id);
      setPages(opened);
      setName(`${withoutExtension(source.file.name)}${suffix}`);
      view.setZoom(null);
    } catch (error) {
      close();
      setErrors([describeError(error, "This PDF couldn't be opened. Try another copy of the file.")]);
    }
  };

  useHandedFiles((files) => void open(files));

  return {
    /** The open file. Undefined until its pages are known. */
    source: pages.length > 0 ? sources[0] : undefined,
    pages, previews, opening, errors, setErrors, name, setName, saved, view, open, close,
  };
}

export type OnePdf = ReturnType<typeof useOnePdf>;
