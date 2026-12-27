import { useCallback, useEffect, useRef, useState } from "react";

/** Holds the finished file. Setting a new one, or null, releases the old one from memory. */
export function useDownload() {
  const [url, setUrl] = useState<string | null>(null);
  const current = useRef<string | null>(null);

  const setDownload = useCallback((blob: Blob | null) => {
    if (current.current) URL.revokeObjectURL(current.current);
    current.current = blob ? URL.createObjectURL(blob) : null;
    setUrl(current.current);
  }, []);

  // Next.js can keep a left page in the background, so the old link must go as well.
  useEffect(() => () => setDownload(null), [setDownload]);

  return [url, setDownload] as const;
}
