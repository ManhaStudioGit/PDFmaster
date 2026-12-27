import type { PDFDocumentProxy } from "pdfjs-dist";
import { arrangeText, usualSize, type Piece } from "../pdf/words.ts";
import { readPieces } from "../wordFile";
import { plain, type DocBlock } from "./blocks.ts";

const NUMBERED = /^\d{1,3}[.)]\s+/;

/** Reads the text of a PDF as paragraphs, headings and lists. Each page is its own list of parts. */
export async function readPdfPages(pdf: PDFDocumentProxy, { pageNumbers = false } = {}): Promise<DocBlock[][]> {
  const pages: Piece[][] = [];
  const heights: number[] = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    pages.push(await readPieces(pdf, number));
    heights.push((await pdf.getPage(number)).getViewport({ scale: 1 }).height);
  }
  const usual = usualSize(pages);
  return pages.map((pieces, index) => arrangeText(pieces, heights[index], usual, { structure: true, pageNumbers }).map(({ text, style }): DocBlock => {
    if (style === "title" || style === "heading") return { kind: "heading", level: style === "title" ? 1 : 2, spans: plain(text) };
    if (style === "bullet") return { kind: "item", ordered: false, level: 0, spans: plain(text) };
    if (NUMBERED.test(text)) return { kind: "item", ordered: true, level: 0, spans: plain(text.replace(NUMBERED, "")) };
    return { kind: "paragraph", spans: plain(text) };
  }));
}
