import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { describeError } from "./pdfErrors";
import { previewPicture } from "./browser";
import type { Report } from "./useSavedFile";
import type { Picture } from "./useImages";

export type Made = { key: string; blob: Blob; url: string; width: number; height: number };
type Result = Made | { key: string; problem: string };

const FAILED = "This picture couldn't be changed. It may be too large for this device.";
/** Typing and dragging settle before the work starts. */
const WAIT = 200;

/**
 * Makes the new pictures while the person looks at them, so the sizes on the screen are real.
 * `keyOf` says what a new picture depends on. It is made again only when that changes.
 */
export function useConverted(images: Picture[], current: Picture | undefined, keyOf: (image: Picture) => string, convert: (image: Picture) => Promise<Blob>) {
  const [results, setResults] = useState<Record<string, Result>>({});
  const urls = useRef(new Map<string, string>());

  const make = async (image: Picture): Promise<Result> => {
    const key = keyOf(image);
    const done = results[image.id];
    if (done?.key === key) return done;
    try {
      const blob = await convert(image);
      const { width, height } = await previewPicture(new File([blob], image.file.name, { type: blob.type }), 1);
      return { key, blob, width, height, url: "" };
    } catch (error) {
      return { key, problem: describeError(error, FAILED) };
    }
  };
  const keep = useCallback((id: string, result: Result) => {
    if ("blob" in result && !result.url) {
      const old = urls.current.get(id);
      if (old) URL.revokeObjectURL(old);
      result.url = URL.createObjectURL(result.blob);
      urls.current.set(id, result.url);
    }
    setResults((prev) => (prev[id] === result ? prev : { ...prev, [id]: result }));
  }, []);
  const makeNow = useEffectEvent(make);
  const inOrder = useEffectEvent(() => (current ? [current, ...images.filter((image) => image !== current)] : images));

  const wanted = images.map((image) => `${image.id} ${keyOf(image)}`).join("\n");
  const first = current?.id;
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      for (const image of inOrder()) {
        const result = await makeNow(image);
        if (cancelled) return;
        keep(image.id, result);
      }
    }, WAIT);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [wanted, first, keep]);

  useEffect(() => {
    const made = urls.current;
    return () => made.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const resultOf = (image: Picture) => {
    const result = results[image.id];
    return result?.key === keyOf(image) ? result : undefined;
  };
  /** The new pictures that are ready. */
  const madeOf = (image: Picture) => {
    const result = resultOf(image);
    return result && "blob" in result ? result : undefined;
  };
  const problemOf = (image: Picture) => {
    const result = resultOf(image);
    return result && "problem" in result ? result.problem : undefined;
  };
  /** The last new picture, even when a newer one is on its way. */
  const latestOf = (image: Picture) => {
    const result = results[image.id];
    return result && "blob" in result ? result : undefined;
  };
  /** Makes what is still missing of these pictures, and gives all of it. */
  const finish = async (report: Report, images: Picture[]) => {
    const all: { image: Picture; result: Result }[] = [];
    for (const [index, image] of images.entries()) {
      report(index + 1, images.length);
      const result = await make(image);
      keep(image.id, result);
      all.push({ image, result });
    }
    return all;
  };
  return { madeOf, latestOf, problemOf, finish };
}
