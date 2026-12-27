import { useCallback, useState } from "react";
import { pdfBlob } from "./browser";
import { SAVE_FAILED, describeError } from "./pdfErrors";
import { useDownload } from "./useDownload";

/** Runs a tool's save and holds the finished file until the person goes back or leaves. */
export function useSavedFile(onError: (messages: string[]) => void) {
  const [url, setDownload] = useDownload();
  const [blob, setBlob] = useState<Blob | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async (makeFile: () => Promise<Uint8Array>) => {
    setSaving(true);
    onError([]);
    try {
      const made = pdfBlob(await makeFile());
      setBlob(made);
      setDownload(made);
    } catch (error) {
      onError([describeError(error, SAVE_FAILED)]);
    } finally {
      setSaving(false);
    }
  };

  const clear = useCallback(() => {
    setBlob(null);
    setDownload(null);
  }, [setDownload]);

  /** Null until the file is finished. */
  const finished = url && blob ? { url, blob } : null;
  return { finished, saving, save, clear };
}
