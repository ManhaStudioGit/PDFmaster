import { PDFDocument } from "pdf-lib";
import { drawAnnotation } from "../components/markup/drawing";
import { canvasToBytes } from "./browser";
import type { Annotation } from "./pdf/edit.ts";
import { openPdf, renderPage, type RenderedPage } from "./pdfjs";
import type { Report } from "./useSavedFile";

/** Draws the pages one at a time, so a long file doesn't fill the memory. */
async function forEachPage(file: File, scale: number, indices: number[] | null, report: Report, work: (page: RenderedPage, index: number) => Promise<void>) {
  const pdf = await openPdf(file);
  try {
    const wanted = indices ?? Array.from({ length: pdf.numPages }, (_, index) => index);
    for (const [done, index] of wanted.entries()) {
      report(done + 1, wanted.length);
      await work(await renderPage(pdf, index + 1, scale), index);
    }
  } finally {
    await pdf.loadingTask.destroy();
  }
}

/** The picture gets smaller, but the page keeps its original size. */
async function addPicturePage(doc: PDFDocument, { width, height, canvas }: RenderedPage, quality: number) {
  const image = await doc.embedJpg(await canvasToBytes(canvas, "image/jpeg", quality));
  doc.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
}

/** Turns every page into a picture of `scale` pixels for each point. */
export async function compressPdf(file: File, { scale, quality }: { scale: number; quality: number }, report: Report) {
  const doc = await PDFDocument.create();
  await forEachPage(file, scale, null, report, (page) => addPicturePage(doc, page, quality));
  return doc.save();
}

/** Paints over the marked areas, then keeps only the resulting pictures, so nothing stays underneath. */
export async function redactPdf(file: File, areas: Annotation[][], report: Report) {
  const doc = await PDFDocument.create();
  await forEachPage(file, 2, null, report, async (page, index) => {
    const { canvas, width, height } = page;
    const context = canvas.getContext("2d")!;
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    for (const area of areas[index]) {
      // Slightly larger, because the pixels on the very edge are only partly painted.
      const box = { x: area.x - 0.5, y: area.y - 0.5, width: area.width + 1, height: area.height + 1 };
      drawAnnotation(context, { ...area, ...box }, () => {});
    }
    await addPicturePage(doc, page, 0.95);
  });
  return doc.save();
}

/** Saves one page as a JPG, or several as JPG files in a ZIP. */
export async function pagesToJpg(file: File, indices: number[], name: string, report: Report) {
  const pictures: { name: string; blob: Blob }[] = [];
  await forEachPage(file, 2, indices, report, async ({ canvas }, index) => {
    const bytes = await canvasToBytes(canvas, "image/jpeg", 0.9);
    pictures.push({ name: `${name}-page-${index + 1}.jpg`, blob: new Blob([bytes as BlobPart], { type: "image/jpeg" }) });
  });
  if (pictures.length === 1) return pictures[0].blob;
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  pictures.forEach((picture) => zip.file(picture.name, picture.blob));
  return zip.generateAsync({ type: "blob" });
}
