import { useCallback, useEffect, useRef, useState } from "react";
import { previewPicture } from "./browser";
import { useHandedFiles } from "./handedFiles";
import { forgetImage } from "./images/picture.ts";
import { sizedSvg } from "./images/svg.ts";
import { stepItems } from "./pageOrder";
import { describeError } from "./pdfErrors";

/** A picture that was added to a tool. Its size is the one it is displayed at. */
export type Picture = { id: string; file: File; width: number; height: number; thumbnail: string; url: string };

const FAILED = "It couldn't be opened. It may be damaged, or of a kind this browser doesn't know.";
const why = (file: File, kinds: string) => (/\.hei[cf]$/i.test(file.name)
  ? `${file.name} was not added. HEIC photos can't be opened yet. Save it as a JPG on your phone first.`
  : `${file.name} was not added. Choose ${kinds} files.`);

/** The pictures of a tool, and the one that is shown large. */
export function useImages(kinds: string) {
  const [images, setImages] = useState<Picture[]>([]);
  const [currentId, setCurrentId] = useState("");
  const [opening, setOpening] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  // Goes up when everything is closed, so pictures that are still opening are dropped.
  const session = useRef(0);
  const urls = useRef(new Set<string>());

  const clear = useCallback(() => {
    session.current++;
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current.clear();
    forgetImage();
  }, []);
  useEffect(() => clear, [clear]);

  const add = async (files: File[], rejected: File[] = []) => {
    const mine = session.current;
    const problems = rejected.map((file) => why(file, kinds));
    setErrors([]);
    for (const chosen of files) {
      setOpening(chosen.name);
      try {
        const file = chosen.type === "image/svg+xml" ? await sizedSvg(chosen) : chosen;
        const { width, height, url: thumbnail } = await previewPicture(file, 160);
        if (mine !== session.current) return;
        const url = URL.createObjectURL(file);
        urls.current.add(url);
        const picture = { id: crypto.randomUUID(), file, width, height, thumbnail, url };
        setImages((prev) => [...prev, picture]);
        setCurrentId((prev) => prev || picture.id);
      } catch (error) {
        problems.push(`${chosen.name} was not added. ${describeError(error, FAILED)}`);
      }
      if (mine !== session.current) return;
    }
    setOpening(null);
    setErrors(problems);
  };
  useHandedFiles((files) => void add(files));

  const remove = (id: string) => {
    const index = images.findIndex((image) => image.id === id);
    const rest = images.filter((image) => image.id !== id);
    URL.revokeObjectURL(images[index].url);
    urls.current.delete(images[index].url);
    setImages(rest);
    setCurrentId(rest[Math.min(index, rest.length - 1)]?.id ?? "");
  };
  const move = (id: string, step: "earlier" | "later") => setImages((prev) => stepItems(prev, [id], step));
  const close = () => {
    clear();
    setImages([]);
    setCurrentId("");
    setOpening(null);
    setErrors([]);
  };

  const current = images.find((image) => image.id === currentId) ?? images[0];
  return { images, current, show: setCurrentId, add, remove, move, close, opening, errors, setErrors };
}
