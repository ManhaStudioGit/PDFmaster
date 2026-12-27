import type { PDFDocumentProxy } from "pdfjs-dist";
import { canvasToBytes } from "./browser";
import { arrangeText, joinAreas, usualSize, type Area, type Piece, type TextBlock, type TextChoices } from "./pdf/words.ts";
import { loadEngine, renderPage } from "./pdfjs";
import type { Report } from "./useSavedFile";

export type PictureBlock = { kind: "picture"; y: number; width: number; height: number; bytes: Uint8Array; url: string };
export type Block = TextBlock | PictureBlock;
export type WordChoices = TextChoices & { pictures: boolean };

/** Room for text on an A4 page with Word's usual margins, in points. */
export const TEXT_WIDTH = 451;
const TEXT_HEIGHT = 690;
/** Smaller pictures are usually dots and lines. */
const SMALLEST = 14;

export async function readPieces(pdf: PDFDocumentProxy, number: number): Promise<Piece[]> {
  const page = await pdf.getPage(number);
  const viewport = page.getViewport({ scale: 1 });
  const { items } = await page.getTextContent();
  return items.flatMap((item) => {
    if (!("str" in item)) return [];
    const [x, y] = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
    return [{ text: item.str, x, y, width: item.width, size: Math.hypot(item.transform[2], item.transform[3]) }];
  });
}

/** Where the pictures are on a page, as displayed. */
async function pictureAreas(pdf: PDFDocumentProxy, number: number) {
  const { OPS, Util } = await loadEngine();
  const page = await pdf.getPage(number);
  const viewport = page.getViewport({ scale: 1 });
  const { fnArray, argsArray } = await page.getOperatorList();
  let matrix = viewport.transform as number[];
  const saved: number[][] = [];
  const areas: Area[] = [];
  fnArray.forEach((operation, index) => {
    if (operation === OPS.save) saved.push(matrix);
    else if (operation === OPS.restore || operation === OPS.paintFormXObjectEnd) matrix = saved.pop() ?? matrix;
    else if (operation === OPS.transform) matrix = Util.transform(matrix, argsArray[index]);
    else if (operation === OPS.paintFormXObjectBegin) {
      saved.push(matrix);
      if (argsArray[index][0]) matrix = Util.transform(matrix, argsArray[index][0]);
    } else if (operation === OPS.paintImageXObject || operation === OPS.paintInlineImageXObject) {
      const [a, b, c, d, e, f] = matrix;
      const xs = [e, e + a, e + c, e + a + c];
      const ys = [f, f + b, f + d, f + b + d];
      areas.push({
        left: Math.max(0, Math.min(...xs)), top: Math.max(0, Math.min(...ys)),
        right: Math.min(viewport.width, Math.max(...xs)), bottom: Math.min(viewport.height, Math.max(...ys)),
      });
    }
  });
  return joinAreas(areas.filter((area) => area.right > area.left && area.bottom > area.top))
    .filter((area) => area.right - area.left >= SMALLEST && area.bottom - area.top >= SMALLEST);
}

/** Cuts the pictures out of the drawn page, so they look exactly as they do there. */
async function readPictures(pdf: PDFDocumentProxy, number: number, hasText: boolean): Promise<PictureBlock[]> {
  const areas = await pictureAreas(pdf, number);
  if (areas.length === 0) return [];
  const scale = 2;
  const { canvas, width: pageWidth, height: pageHeight } = await renderPage(pdf, number, scale);
  const blocks: PictureBlock[] = [];
  for (const { left, top, right, bottom } of areas) {
    const [width, height] = [right - left, bottom - top];
    // Behind the text of a whole page it is only a background.
    if (hasText && width * height > pageWidth * pageHeight * 0.85) continue;
    const cut = document.createElement("canvas");
    cut.width = Math.round(width * scale);
    cut.height = Math.round(height * scale);
    cut.getContext("2d")!.drawImage(canvas, -left * scale, -top * scale);
    const fit = Math.min(1, TEXT_WIDTH / width, TEXT_HEIGHT / height);
    blocks.push({
      kind: "picture", y: top, width: width * fit, height: height * fit,
      bytes: await canvasToBytes(cut, "image/jpeg", 0.9), url: cut.toDataURL("image/jpeg", 0.8),
    });
  }
  return blocks;
}

const hasWords = (pieces: Piece[]) => pieces.some((piece) => piece.text.trim() !== "");

/** Reads an open PDF for Word. Every page is read once and kept. */
export function wordReader(pdf: PDFDocumentProxy) {
  let text: Promise<Piece[][]> | undefined;
  const pictures = new Map<number, Promise<PictureBlock[]>>();

  const readText = () => text ??= (async () => {
    const pages: Piece[][] = [];
    for (let number = 1; number <= pdf.numPages; number++) pages.push(await readPieces(pdf, number));
    return pages;
  })();

  const picturesOn = (number: number, hasText: boolean) => {
    const known = pictures.get(number) ?? readPictures(pdf, number, hasText);
    pictures.set(number, known);
    return known;
  };

  return {
    /** The numbers of the pages without any text. */
    emptyPages: async () => (await readText()).flatMap((pieces, index) => (hasWords(pieces) ? [] : [index + 1])),

    /** What a page becomes in Word, from top to bottom. */
    async blocksOf(number: number, choices: WordChoices): Promise<Block[]> {
      const pages = await readText();
      const { height } = (await pdf.getPage(number)).getViewport({ scale: 1 });
      const blocks: Block[] = arrangeText(pages[number - 1], height, usualSize(pages), choices);
      for (const picture of choices.pictures ? await picturesOn(number, hasWords(pages[number - 1])) : []) {
        const next = blocks.findIndex((block) => block.y > picture.y);
        blocks.splice(next < 0 ? blocks.length : next, 0, picture);
      }
      return blocks;
    },
  };
}

export type WordReader = ReturnType<typeof wordReader>;

/** Puts the chosen pages into a Word document. */
export async function makeWordFile(reader: WordReader, numbers: number[], choices: WordChoices, report: Report) {
  const { Document, HeadingLevel, ImageRun, Packer, PageBreak, Paragraph, TextRun } = await import("docx");
  const paragraphs: InstanceType<typeof Paragraph>[] = [];
  for (const [index, number] of numbers.entries()) {
    report(index + 1, numbers.length);
    if (index > 0) paragraphs.push(new Paragraph({ children: [new PageBreak()] }));
    for (const block of await reader.blocksOf(number, choices)) {
      if (block.kind === "picture") {
        // Word counts pictures in pixels, 96 for each inch.
        const transformation = { width: Math.round((block.width * 96) / 72), height: Math.round((block.height * 96) / 72) };
        paragraphs.push(new Paragraph({ children: [new ImageRun({ type: "jpg", data: block.bytes, transformation })], spacing: { after: 120 } }));
        continue;
      }
      const { text, style } = block;
      paragraphs.push(new Paragraph({
        children: [new TextRun(text)],
        spacing: { before: style === "heading" ? 160 : 0, after: 120 },
        ...(style === "title" && { heading: HeadingLevel.HEADING_1 }),
        ...(style === "heading" && { heading: HeadingLevel.HEADING_2 }),
        ...(style === "bullet" && { bullet: { level: 0 } }),
      }));
    }
  }
  return Packer.toBlob(new Document({ sections: [{ children: paragraphs }] }));
}
