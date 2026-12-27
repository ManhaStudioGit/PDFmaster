import { isKind } from "../fileKinds";
import { openPdf } from "../pdfjs";
import type { DocBlock } from "./blocks.ts";

/** Opens a PDF, Word, text, Markdown or HTML file and gives its parts. */
export async function readDocument(file: File): Promise<DocBlock[]> {
  if (isKind(file, "pdf")) {
    const { readPdfPages } = await import("./readPdf");
    const pdf = await openPdf(file);
    try {
      return (await readPdfPages(pdf)).flat();
    } finally {
      await pdf.loadingTask.destroy();
    }
  }
  if (isKind(file, "word")) return (await import("./readWord")).readWord(file);
  const text = await readText(file);
  if (isKind(file, "web")) return (await import("./readHtml")).readHtml(text);
  const { readMarkdown, readPlainText } = await import("./readMarkdown.ts");
  return /\.(md|markdown)$/i.test(file.name) || file.type === "text/markdown" ? readMarkdown(text) : readPlainText(text);
}

/** Text files don't say how their letters are stored. UTF-8 is tried first, then the older Windows way. */
export async function readText(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
