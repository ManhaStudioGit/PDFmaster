import { useCallback, useRef, useState } from "react";
import { useHandedFiles } from "./handedFiles";
import { withoutEnding } from "./pageOrder";
import { describeError } from "./pdfErrors";

/** Opens one file and keeps what was read from it. A file that can't be read is explained in `errors`. */
export function useOneFile<T>({ read, wrongKind, failed }: {
  /** `say` changes the words on the screen while the file is being read. */
  read: (file: File, say: (words: string) => void) => Promise<T>;
  /** Said after the name of a file of the wrong kind, such as "isn't a Word file". */
  wrongKind: string;
  /** Said when the file can't be read. A reader can throw a `ReadableError` to say something else. */
  failed: string;
}) {
  const [opened, setOpened] = useState<{ file: File; content: T } | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [name, setName] = useState("");
  // Goes up when the file is closed, so work that is still running is dropped.
  const session = useRef(0);

  const close = useCallback(() => {
    session.current++;
    setOpened(null);
    setOpening(null);
    setErrors([]);
  }, []);

  const open = async (files: File[], rejected: File[] = []) => {
    close();
    const file = files[0];
    if (!file) {
      if (rejected[0]) setErrors([`${rejected[0].name} was not added because it ${wrongKind}.`]);
      return;
    }
    const mine = session.current;
    setOpening(file.name);
    try {
      const content = await read(file, (words) => { if (mine === session.current) setOpening(words); });
      if (mine !== session.current) return;
      setOpened({ file, content });
      setName(withoutEnding(file.name));
    } catch (error) {
      const reason = describeError(error, failed);
      if (mine === session.current) setErrors([reason]);
    } finally {
      if (mine === session.current) setOpening(null);
    }
  };
  useHandedFiles((files) => void open(files));

  return { file: opened?.file, content: opened?.content, opening, errors, setErrors, name, setName, open, close };
}
