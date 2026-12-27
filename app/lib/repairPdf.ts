import { PDFDocument } from "pdf-lib";
import { pagesToPictures } from "./pagePictures";
import { PdfFileError } from "./pdfErrors";
import { writeNewEnd } from "./pdf/rescue.ts";
import { openPdf, renderPage } from "./pdfjs";
import type { Report } from "./useSavedFile";

export type Repaired = {
  bytes: Uint8Array;
  pageCount: number;
  /** "rebuilt" keeps text and pictures. "pictures" is the last way out: each page is drawn and stored as a picture. */
  way: "rebuilt" | "pictures";
  /** Pages that stay empty or incomplete, counted from 1. */
  unreadable: number[];
};

const asFile = (bytes: BlobPart, name: string) => new File([bytes], name, { type: "application/pdf" });

/** Some programs put other data before the PDF, such as the headers of a download. */
async function withoutLeadingJunk(file: File) {
  const start = new TextDecoder("latin1").decode(await file.slice(0, 4096).arrayBuffer()).indexOf("%PDF-");
  return start > 0 ? asFile(await file.slice(start).arrayBuffer(), file.name) : file;
}

/** Draws every page once, small, to see which ones can be read. */
async function check(file: File, report: Report) {
  const pdf = await openPdf(file);
  const unreadable: number[] = [];
  try {
    for (let number = 1; number <= pdf.numPages; number++) {
      report(number, pdf.numPages);
      await renderPage(pdf, number, 0.2).catch(() => unreadable.push(number));
    }
    return { pageCount: pdf.numPages, unreadable };
  } finally {
    await pdf.loadingTask.destroy();
  }
}

/** Reads what is left of a broken PDF and writes a clean one. Fails when no page can be found. */
export async function repairPdf(original: File, report: Report): Promise<Repaired> {
  let file = await withoutLeadingJunk(original);
  let before: Awaited<ReturnType<typeof check>>;
  try {
    before = await check(file, report);
  } catch (error) {
    const rescued = error instanceof PdfFileError && error.problem !== "locked" ? writeNewEnd(new Uint8Array(await file.arrayBuffer())) : null;
    if (!rescued) throw error;
    file = asFile(rescued as BlobPart, file.name);
    before = await check(file, report);
  }
  try {
    const doc = await PDFDocument.load(await file.arrayBuffer(), { throwOnInvalidObject: false });
    const bytes = await doc.save();
    const after = await check(asFile(bytes as BlobPart, file.name), report);
    if (after.pageCount >= before.pageCount && after.unreadable.length <= before.unreadable.length) return { bytes, ...after, way: "rebuilt" };
  } catch (error) {
    if (error instanceof PdfFileError && error.problem === "locked") throw error;
    console.error(error);
  }
  const { bytes } = await pagesToPictures(file, { sharpness: 200, quality: 0.9, gray: false }, report);
  return { bytes, ...before, way: "pictures" };
}
