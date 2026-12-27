import type { PDFDocument } from "pdf-lib";
import { boxFromPoints, getPageView, type Box } from "./geometry.ts";

/** Shows only part of each page. The boxes are shares of the page as it is displayed. What is outside stays in the file, hidden. */
export async function cropPages(doc: PDFDocument, boxes: Box[]) {
  doc.getPages().forEach((page, index) => {
    const box = boxes[index];
    if (box.width >= 1 && box.height >= 1) return;
    const view = getPageView(page);
    const { x, y, width, height } = boxFromPoints(
      view.toPdf({ x: box.x * view.width, y: box.y * view.height }),
      view.toPdf({ x: (box.x + box.width) * view.width, y: (box.y + box.height) * view.height }),
    );
    // Print programs look at the other boxes, so they get the same shape.
    page.setCropBox(x, y, width, height);
    page.setBleedBox(x, y, width, height);
    page.setTrimBox(x, y, width, height);
    page.setArtBox(x, y, width, height);
  });
  return doc.save();
}
