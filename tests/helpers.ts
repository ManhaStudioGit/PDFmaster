import { PDFDocument, PDFName, PDFRawStream, StandardFonts, degrees, decodePDFRawStream } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

/** All test files are generated here, so no real documents are needed. */
export async function makePdf(options: { pages?: number; rotation?: number; size?: [number, number] } = {}) {
  const { pages = 3, rotation = 0, size = [600, 800] } = options;
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) {
    const page = doc.addPage(size);
    page.setRotation(degrees(rotation));
    page.drawText(`Page ${i} SECRET${i}`, { x: 50, y: 700, size: 20, font });
  }
  return doc;
}

export async function reload(doc: PDFDocument) {
  return PDFDocument.load(await doc.save());
}

export type TextItem = { text: string; x: number; y: number; angle: number; size: number };

/** Reads text back as it is displayed: top-left origin, clockwise angle in degrees. */
export async function readText(bytes: Uint8Array): Promise<TextItem[][]> {
  const pdf = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const pages: TextItem[][] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1 });
    const { items } = await page.getTextContent();
    pages.push(items.flatMap((item) => {
      if (!("str" in item) || !item.str.trim()) return [];
      const [a, b, c, d, e, f] = item.transform;
      const [va, vb, vc, vd, ve, vf] = viewport.transform;
      return [{
        text: item.str,
        x: va * e + vc * f + ve,
        y: vb * e + vd * f + vf,
        angle: Math.round((Math.atan2(vb * a + vd * b, va * a + vc * b) * 180) / Math.PI),
        size: Math.hypot(c, d),
      }];
    }));
  }
  await pdf.loadingTask.destroy();
  return pages;
}

export const textOf = (pages: TextItem[][]) => pages.map((page) => page.map((item) => item.text).join(" "));

/** Everything stored in the file, including objects no page shows. */
export async function everythingIn(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes);
  return doc.context.enumerateIndirectObjects().map(([, object]) => {
    if (!(object instanceof PDFRawStream)) return object.toString();
    try {
      return `${object.dict} ${new TextDecoder("latin1").decode(decodePDFRawStream(object).decode())}`;
    } catch {
      return object.dict.toString();
    }
  }).join("\n");
}

/** pdf-lib writes text as hex, so searches use the same form. */
export const hex = (text: string) =>
  [...text].map((char) => char.charCodeAt(0).toString(16).padStart(2, "0")).join("").toUpperCase();

export function linkTo(doc: PDFDocument, from: number, to: number) {
  const pages = doc.getPages();
  const link = doc.context.register(doc.context.obj({
    Type: "Annot", Subtype: "Link", Rect: [0, 0, 50, 50],
    P: pages[from].ref, Dest: [pages[to].ref, "Fit"],
  }));
  pages[from].node.set(PDFName.of("Annots"), doc.context.obj([link]));
}

// A 2 x 1 PNG: one red pixel, one blue pixel.
export const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAADUlEQVR4nGP4zwAE/wEHAAH/4iOeWQAAAABJRU5ErkJggg==";

export const near = (actual: number, expected: number, tolerance = 0.6) => Math.abs(actual - expected) <= tolerance;

export const dataUrlSize = (dataUrl: string) => ({
  bytes: Uint8Array.from(atob(dataUrl.split(",")[1]), (char) => char.charCodeAt(0)),
  width: 60,
  height: 24,
});
