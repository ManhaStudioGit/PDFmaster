import { StandardFonts, rgb, type PDFDocument, type PDFImage } from "pdf-lib";
import { getPageView, placeBox, type Box, type Point } from "./geometry.ts";
import { embedImage } from "./images.ts";
import { prepareText, type TextRasterizer } from "./text.ts";

/** A position as a share of the page, so it also fits pages of another size. */
export type RelativePoint = Point;

function boxAround(center: Point, width: number, height: number): Box {
  return { x: center.x - width / 2, y: center.y - height / 2, width, height };
}

export const WATERMARK_COLOR = "#333333";

export async function addWatermark(
  doc: PDFDocument,
  options: { text: string; size: number; opacity: number; radians: number; center: RelativePoint },
  rasterize?: TextRasterizer,
) {
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const text = await prepareText(
    doc, font, options.text,
    { size: options.size, color: WATERMARK_COLOR, rgb: rgb(0.2, 0.2, 0.2), bold: true },
    rasterize,
  );
  for (const page of doc.getPages()) {
    const view = getPageView(page);
    const center = { x: options.center.x * view.width, y: options.center.y * view.height };
    text.draw(page, view, boxAround(center, text.width, text.height), options.radians, options.opacity);
  }
  return doc.save();
}

export type NumberFormat = "number" | "page_x" | "x_of_y";

export function formatPageNumber(format: NumberFormat, page: number, total: number) {
  if (format === "page_x") return `Page ${page}`;
  if (format === "x_of_y") return `${page} of ${total}`;
  return `${page}`;
}

export async function addPageNumbers(
  doc: PDFDocument,
  options: { format: NumberFormat; size: number; startPage: number; center: RelativePoint },
) {
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  for (let i = 0; i < pages.length; i++) {
    if (i + 1 < options.startPage) continue;
    const text = await prepareText(
      doc, font, formatPageNumber(options.format, i + 1, pages.length),
      { size: options.size, color: WATERMARK_COLOR, rgb: rgb(0.2, 0.2, 0.2), bold: false },
    );
    const view = getPageView(pages[i]);
    const center = { x: options.center.x * view.width, y: options.center.y * view.height };
    text.draw(pages[i], view, boxAround(center, text.width, text.height), 0);
  }
  return doc.save();
}

export type Signature = Box & { pageIndex: number; rotation: number; image: Uint8Array };

export async function addSignatures(doc: PDFDocument, signatures: Signature[]) {
  const embedded = new Map<Uint8Array, PDFImage>();
  for (const signature of signatures) {
    let image = embedded.get(signature.image);
    if (!image) {
      image = await embedImage(doc, signature.image);
      embedded.set(signature.image, image);
    }
    const page = doc.getPage(signature.pageIndex);
    page.drawImage(image, placeBox(getPageView(page), signature, signature.rotation));
  }
  return doc.save();
}
