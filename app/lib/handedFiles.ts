import { useEffect, useEffectEvent } from "react";
import type { Tool } from "./tools";

/** Files on their way from one page to the next. They stay in this tab's memory. */
let handed: File[] = [];

export const isPdf = (file: File) => file.type === "application/pdf" || /\.pdf$/i.test(file.name);
export const isPicture = (file: File) => file.type === "image/png" || file.type === "image/jpeg";

/** The files a tool can open. Empty when it can't work with this choice. */
export function filesFor(tool: Tool, files: File[]) {
  const usable = files.filter(tool.opens === "pictures" ? isPicture : isPdf);
  return usable.length === 1 || tool.multiple ? usable : [];
}

/** Call this just before following a link to a tool. */
export function handFiles(files: File[]) {
  handed = files;
}

/** Opens files that another page passed on, as if the person had chosen them here. */
export function useHandedFiles(onFiles: (files: File[]) => void) {
  const receive = useEffectEvent(onFiles);
  useEffect(() => {
    const timer = setTimeout(() => {
      const files = handed;
      handed = [];
      if (files.length > 0) receive(files);
    });
    return () => clearTimeout(timer);
  }, []);
}
