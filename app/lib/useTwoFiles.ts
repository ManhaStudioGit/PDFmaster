import { useState } from "react";

/** Collects an older and a newer version, whether they are chosen together or one after the other. */
export function useTwoFiles(onBoth: (older: File, newer: File) => void) {
  const [first, setFirst] = useState<File | null>(null);
  const [problems, setProblems] = useState<string[]>([]);

  const add = (files: File[], rejected: File[] = []) => {
    setProblems(rejected.map((file) => `${file.name} was not added because this tool can't open it.`));
    const all = first ? [first, ...files] : files;
    if (all.length === 0) return;
    if (all.length === 1) {
      setFirst(all[0]);
      return;
    }
    setFirst(null);
    // The date tells which one is older. Files that were chosen one by one keep their order.
    const [a, b] = all;
    if (!first && a.lastModified > b.lastModified) onBoth(b, a);
    else onBoth(a, b);
  };
  const reset = () => {
    setFirst(null);
    setProblems([]);
  };
  const words = first
    ? { title: "Now add the newer version", description: `The older version is ${first.name}.` }
    : { title: "Drop both versions here", description: "Choose the older and the newer file, together or one after the other." };
  return { add, reset, problems, words };
}
