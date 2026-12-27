import { useCallback, useRef, useState } from "react";
import { pdfBlob } from "./browser";
import { SAVE_FAILED, describeError } from "./pdfErrors";
import { useDownload } from "./useDownload";

export type Report = (done: number, total: number) => void;

/** Runs a tool's save and holds the finished file until the person goes back or leaves. */
export function useSavedFile(onError: (messages: string[]) => void) {
  const [url, setDownload] = useDownload();
  const [blob, setBlob] = useState<Blob | null>(null);
  const [saving, setSaving] = useState(false);
  // Goes up when a save is stopped, so what it still makes is dropped.
  const run = useRef(0);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  /** Bytes are saved as a PDF. Give null when there is nothing to save, after saying why. */
  const save = async (makeFile: (report: Report) => Promise<Uint8Array | Blob | null>, failed = SAVE_FAILED) => {
    const mine = ++run.current;
    setSaving(true);
    onError([]);
    try {
      const file = await makeFile((done, total) => { if (mine === run.current) setProgress({ done, total }); });
      if (!file || mine !== run.current) return;
      const made = file instanceof Blob ? file : pdfBlob(file);
      setBlob(made);
      setDownload(made);
    } catch (error) {
      const reason = describeError(error, failed);
      if (mine === run.current) onError([reason]);
    } finally {
      if (mine === run.current) {
        setSaving(false);
        setProgress(null);
      }
    }
  };
  /** Leaves a long save. The tool has to end the work itself. */
  const stop = () => {
    run.current++;
    setSaving(false);
    setProgress(null);
  };

  const clear = useCallback(() => {
    setBlob(null);
    setDownload(null);
  }, [setDownload]);

  /** Null until the file is finished. */
  const finished = url && blob ? { url, blob } : null;
  return { finished, saving, progress, save, stop, clear };
}
