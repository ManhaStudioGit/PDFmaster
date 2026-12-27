import { PDFDocument } from "pdf-lib";
import { drawAnnotation } from "../components/markup/drawing";
import { canvasToBytes, loadForSaving } from "./browser";
import type { Annotation } from "./pdf/edit.ts";
import type { Box } from "./pdf/geometry.ts";
import { shrinkPictures, type StoredPicture } from "./pdf/shrink.ts";
import { openPdf, renderPage, type RenderedPage } from "./pdfjs";
import type { Report } from "./useSavedFile";
import { zipFiles } from "./zipFiles";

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

function turnGray(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d")!;
  const picture = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = picture;
  for (let i = 0; i < data.length; i += 4) data[i] = data[i + 1] = data[i + 2] = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
  context.putImageData(picture, 0, 0);
}

export type CompressOptions = {
  /** Pixels for each inch of the page. */
  sharpness: number;
  /** How much of the JPEG detail is kept, from 0 to 1. */
  quality: number;
  gray: boolean;
};

/** Turns every page into a picture. Text can't be selected afterwards. */
export async function pagesToPictures(file: File, { sharpness, quality, gray }: CompressOptions, report: Report) {
  const doc = await PDFDocument.create();
  await forEachPage(file, sharpness / 72, null, report, (page) => {
    if (gray) turnGray(page.canvas);
    return addPicturePage(doc, page, quality);
  });
  return { bytes: await doc.save(), leftAlone: 0 };
}

async function openStored(picture: StoredPicture) {
  if (picture.kind === "jpeg") {
    // The PDF says how to read the colors, so the browser must not change them.
    return createImageBitmap(new Blob([picture.bytes as BlobPart], { type: "image/jpeg" }), { colorSpaceConversion: "none" });
  }
  const { width, height, channels, pixels } = picture;
  const image = new ImageData(width, height);
  for (let i = 0; i < width * height; i++) {
    for (let channel = 0; channel < 3; channel++) image.data[i * 4 + channel] = pixels[i * channels + (channels === 3 ? channel : 0)];
    image.data[i * 4 + 3] = 255;
  }
  return createImageBitmap(image);
}

/** Makes the pictures in a PDF lighter. Everything else, such as text and links, stays as it is. */
export async function compressPdf(file: File, { sharpness, quality, gray }: CompressOptions, report: Report) {
  const doc = await loadForSaving(file);
  // A picture is never shown larger than its page, so more pixels than this can't be seen.
  const longSide = Math.max(...doc.getPages().map((page) => Math.max(page.getWidth(), page.getHeight())));
  const mostPixels = (longSide / 72) * sharpness;
  const { leftAlone } = await shrinkPictures(doc, {
    always: gray,
    redraw: async (picture) => {
      const bitmap = await openStored(picture);
      const scale = Math.min(1, mostPixels / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d")!;
      context.imageSmoothingQuality = "high";
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      if (gray) turnGray(canvas);
      return { width: canvas.width, height: canvas.height, bytes: await canvasToBytes(canvas, "image/jpeg", quality) };
    },
  }, report);
  return { bytes: await doc.save(), leftAlone };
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
  const pictures: { name: string; data: Blob }[] = [];
  await forEachPage(file, 2, indices, report, async ({ canvas }, index) => {
    const bytes = await canvasToBytes(canvas, "image/jpeg", 0.9);
    pictures.push({ name: `${name}-page-${index + 1}.jpg`, data: new Blob([bytes as BlobPart], { type: "image/jpeg" }) });
  });
  return pictures.length === 1 ? pictures[0].data : zipFiles(pictures);
}

/** Cuts the pages and keeps only pictures of what is left, so nothing stays hidden. The boxes are shares of the page. */
export async function cropToPictures(file: File, boxes: Box[], report: Report) {
  const doc = await PDFDocument.create();
  await forEachPage(file, 2.5, null, report, async ({ canvas, width, height }, index) => {
    const box = boxes[index];
    const cut = document.createElement("canvas");
    cut.width = Math.max(1, Math.round(canvas.width * box.width));
    cut.height = Math.max(1, Math.round(canvas.height * box.height));
    cut.getContext("2d")!.drawImage(canvas, -box.x * canvas.width, -box.y * canvas.height);
    await addPicturePage(doc, { canvas: cut, width: width * box.width, height: height * box.height }, 0.92);
  });
  return doc.save();
}

/** Makes a presentation in which every page is a picture on its own slide. */
export async function pagesToSlides(file: File, indices: number[], report: Report) {
  const { slideParts } = await import("./docs/writeSlides.ts");
  const slides: { width: number; height: number; name: string }[] = [];
  const pictures: { name: string; data: Uint8Array }[] = [];
  await forEachPage(file, 2.5, indices, report, async ({ canvas, width, height }, index) => {
    slides.push({ width, height, name: `Page ${index + 1}` });
    pictures.push({ name: `ppt/media/image${slides.length}.jpg`, data: await canvasToBytes(canvas, "image/jpeg", 0.9) });
  });
  const parts = Object.entries(slideParts(slides)).map(([name, data]) => ({ name, data }));
  return new Blob([await zipFiles([...parts, ...pictures])], { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
}
