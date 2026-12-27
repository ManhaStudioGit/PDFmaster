import type { PDFDocumentProxy } from "pdfjs-dist";
import { PdfFileError } from "./pdfErrors";

async function loadEngine() {
  try {
    // The legacy build also runs in browsers that are a few years old.
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
    return pdfjs;
  } catch (error) {
    throw new PdfFileError("engine", { cause: error });
  }
}

type OpenOptions = {
  /** Set when the tool changes the original file, which protected PDFs don't allow. */
  forEditing?: boolean;
};

/** Opens a PDF for reading. Call `pdf.loadingTask.destroy()` when finished. */
export async function openPdf(file: File, { forEditing = false }: OpenOptions = {}): Promise<PDFDocumentProxy> {
  const pdfjs = await loadEngine();
  const data = await file.arrayBuffer();
  let pdf: PDFDocumentProxy;
  try {
    pdf = await pdfjs.getDocument({
      data,
      cMapUrl: "/pdfjs/cmaps/",
      iccUrl: "/pdfjs/iccs/",
      standardFontDataUrl: "/pdfjs/standard_fonts/",
      wasmUrl: "/pdfjs/wasm/",
    }).promise;
  } catch (error) {
    const { name, message } = error as Error;
    if (name === "PasswordException") throw new PdfFileError("locked", { cause: error });
    if (/worker/i.test(message)) throw new PdfFileError("engine", { cause: error });
    throw new PdfFileError("damaged", { cause: error });
  }

  // Permissions are only listed for encrypted files, including those that open without a password.
  const problem = pdf.numPages === 0 ? "empty" : forEditing && (await pdf.getPermissions()) ? "restricted" : null;
  if (problem) {
    await pdf.loadingTask.destroy();
    throw new PdfFileError(problem);
  }
  return pdf;
}

export type RenderedPage = {
  /** Page size in PDF points, as displayed. */
  width: number;
  height: number;
  canvas: HTMLCanvasElement;
};

export async function renderPage(pdf: PDFDocumentProxy, pageNumber: number, scale: number): Promise<RenderedPage> {
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  await page.render({ canvas, viewport }).promise;
  page.cleanup();
  return { width: viewport.width / scale, height: viewport.height / scale, canvas };
}

/** The size of every page in points, as displayed. */
export async function pageSizes(pdf: PDFDocumentProxy) {
  const sizes: { width: number; height: number }[] = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const { width, height } = (await pdf.getPage(number)).getViewport({ scale: 1 });
    sizes.push({ width, height });
  }
  return sizes;
}

/** Renders a page as a small picture, whatever its real size is. */
export async function renderThumbnail(pdf: PDFDocumentProxy, pageNumber: number, longSide = 400): Promise<PagePreview> {
  const { width, height } = (await pdf.getPage(pageNumber)).getViewport({ scale: 1 });
  const page = await renderPage(pdf, pageNumber, longSide / Math.max(width, height));
  return { width, height, url: page.canvas.toDataURL("image/jpeg", 0.75) };
}

export type PagePreview = { width: number; height: number; url: string };
export type Progress = { current: number; total: number };

/** Renders every page of a file as a picture for display. */
export async function renderPreviews(
  file: File,
  options: OpenOptions & {
    scale?: number;
    jpegQuality?: number;
    onProgress?: (progress: Progress) => void;
  } = {},
): Promise<PagePreview[]> {
  const { scale = 1, jpegQuality, onProgress } = options;
  const pdf = await openPdf(file, options);
  try {
    const previews: PagePreview[] = [];
    onProgress?.({ current: 0, total: pdf.numPages });
    for (let i = 1; i <= pdf.numPages; i++) {
      const { width, height, canvas } = await renderPage(pdf, i, scale);
      const url = jpegQuality ? canvas.toDataURL("image/jpeg", jpegQuality) : canvas.toDataURL("image/png");
      previews.push({ width, height, url });
      onProgress?.({ current: i, total: pdf.numPages });
    }
    return previews;
  } finally {
    await pdf.loadingTask.destroy();
  }
}
