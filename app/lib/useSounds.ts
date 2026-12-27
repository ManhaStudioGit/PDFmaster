import { useEffect, useRef, useState } from "react";
import { useHandedFiles } from "./handedFiles";
import { readMedia } from "./media/engine";
import { stepItems } from "./pageOrder";
import { describeError } from "./pdfErrors";

/** A recording, or a video with sound, that was added to a tool. */
export type Sound = { id: string; file: File; duration: number; channels: number; sampleRate: number; url: string };

const FAILED = "It couldn't be opened. It may be damaged.";

/** The recordings of a tool, in order. */
export function useSounds(kinds: string) {
  const [sounds, setSounds] = useState<Sound[]>([]);
  const [opening, setOpening] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  // Goes up when everything is closed, so files that are still opening are dropped.
  const session = useRef(0);
  const urls = useRef(new Set<string>());

  const clear = () => {
    session.current++;
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current.clear();
  };
  useEffect(() => clear, []);

  const add = async (files: File[], rejected: File[] = []) => {
    const mine = session.current;
    const problems = rejected.map((file) => `${file.name} was not added. Choose ${kinds} files.`);
    setErrors([]);
    for (const file of files) {
      setOpening(file.name);
      try {
        const { duration, sound } = await readMedia(file);
        if (mine !== session.current) return;
        if (sound) {
          const url = URL.createObjectURL(file);
          urls.current.add(url);
          setSounds((prev) => [...prev, { id: crypto.randomUUID(), file, duration, ...sound, url }]);
        } else {
          problems.push(`${file.name} was not added. It has no sound.`);
        }
      } catch (error) {
        problems.push(`${file.name} was not added. ${describeError(error, FAILED)}`);
      }
      if (mine !== session.current) return;
    }
    setOpening(null);
    setErrors(problems);
  };
  useHandedFiles((files) => void add(files));

  const remove = (id: string) => setSounds((prev) => prev.filter((sound) => sound.id !== id));
  const move = (id: string, step: "earlier" | "later") => setSounds((prev) => stepItems(prev, [id], step));
  const close = () => {
    clear();
    setSounds([]);
    setOpening(null);
    setErrors([]);
  };
  return { sounds, add, remove, move, close, opening, errors, setErrors };
}
