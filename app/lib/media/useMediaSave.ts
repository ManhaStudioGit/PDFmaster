import { useEffect, useRef } from "react";
import { useSavedFile, type Report } from "../useSavedFile";

/** Whole percent are enough for the screen. */
export function percentReport(report: Report) {
  let last = -1;
  return (share: number) => {
    const percent = Math.min(100, Math.floor(share * 100));
    if (percent === last) return;
    last = percent;
    report(percent, 100);
  };
}

/** Saves a video or recording. That can take minutes, so it can be stopped. */
export function useMediaSave(onError: (messages: string[]) => void) {
  const saved = useSavedFile(onError);
  const work = useRef<AbortController | null>(null);
  useEffect(() => () => work.current?.abort(), []);
  return {
    ...saved,
    save: (make: (onProgress: (share: number) => void, signal: AbortSignal) => Promise<Blob | null>) => {
      const { signal } = work.current = new AbortController();
      return saved.save((report) => make(percentReport(report), signal), FAILED);
    },
    stop: () => {
      work.current?.abort();
      saved.stop();
    },
  };
}

const FAILED = "The file couldn't be made. It may be damaged, or too large for this device. Your original is unchanged.";
