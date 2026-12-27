import { useCallback, useState } from "react";
import { pdfBlob } from "./browser";
import { SAVE_FAILED, describeError } from "./pdfErrors";
import { useDownload } from "./useDownload";

/** Runs a tool's save and holds the finished file until the person goes back or leaves. */
export function useSavedFile(onError: (messages: string[]) => void) {
  const [url, setDownload] = useDownload();
  const [size, setSize] = useState(0);
  const [saving, setSaving] = useState(false);

  const save = async (makeFile: () => Promise<Uint8Array>) => {
    setSaving(true);
    onError([]);
    try {
      const blob = pdfBlob(await makeFile());
      setSize(blob.size);
      setDownload(blob);
    } catch (error) {
      onError([describeError(error, SAVE_FAILED)]);
    } finally {
      setSaving(false);
    }
  };

  const clear = useCallback(() => setDownload(null), [setDownload]);
  return { url, size, saving, save, clear };
}
