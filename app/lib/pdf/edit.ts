import {
  LineCapStyle, PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage,
} from "pdf-lib";
import {
  centerOf, getPageView, placeBox, rotateAround, toPdfAngle, type Box, type Point,
} from "./geometry.ts";
import { embedImage } from "./images.ts";
import { copyPagesCleanly } from "./pages.ts";
import { prepareText, type TextRasterizer } from "./text.ts";

export type AnnotationType = "text" | "image" | "rectangle" | "circle" | "draw" | "cover";

export type Annotation = Box & {
  id: string;
  type: AnnotationType;
  /** Clockwise, in radians, around the center of the box. */
  rotation: number;
  text?: string;
  fontSize: number;
  color: string;
  /** A hex color, or "transparent". */
  fillColor: string;
  strokeWidth: number;
  /** Freehand points as shares of the box, so they follow when it is moved or resized. */
  points?: Point[];
  imageData?: string;
};

/** Where a page in the editor comes from. */
export type PageSource =
  | { kind: "pdf"; documentId: string; index: number }
  | { kind: "image"; imageData: string };

export type EditedPage = {
  width: number;
  height: number;
  source: PageSource;
  annotations: Annotation[];
};

export function dataUrlToBytes(dataUrl: string) {
  return Uint8Array.from(atob(dataUrl.split(",")[1]), (char) => char.charCodeAt(0));
}

export function hexToRgb(hex: string) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return undefined;
  const channel = (start: number) => parseInt(hex.slice(start, start + 2), 16) / 255;
  return rgb(channel(1), channel(3), channel(5));
}

export function absolutePoints(annotation: Annotation): Point[] {
  return (annotation.points ?? []).map((point) => ({
    x: annotation.x + point.x * annotation.width,
    y: annotation.y + point.y * annotation.height,
  }));
}

/** The largest centered box with the picture's proportions that fits inside the page. */
export function fitInside(picture: { width: number; height: number }, page: { width: number; height: number }, margin = 0): Box {
  const scale = Math.min((page.width - margin * 2) / picture.width, (page.height - margin * 2) / picture.height, 1);
  const width = picture.width * scale;
  const height = picture.height * scale;
  return { x: (page.width - width) / 2, y: (page.height - height) / 2, width, height };
}

async function drawAnnotation(
  doc: PDFDocument, page: PDFPage, font: PDFFont, annotation: Annotation, rasterize?: TextRasterizer,
) {
  const view = getPageView(page);
  const color = hexToRgb(annotation.color) ?? rgb(0, 0, 0);
  const shape = {
    color: hexToRgb(annotation.fillColor),
    borderColor: annotation.strokeWidth > 0 ? color : undefined,
    borderWidth: annotation.strokeWidth / view.unit,
  };

  switch (annotation.type) {
    case "text": {
      if (!annotation.text?.trim()) return;
      const text = await prepareText(
        doc, font, annotation.text,
        { size: annotation.fontSize, color: annotation.color, rgb: color, bold: false },
        rasterize,
      );
      text.draw(page, view, annotation, annotation.rotation);
      return;
    }
    case "rectangle":
    case "cover":
      page.drawRectangle({ ...placeBox(view, annotation, annotation.rotation), ...shape });
      return;
    case "circle":
      page.drawEllipse({
        ...view.toPdf(centerOf(annotation)),
        xScale: annotation.width / 2 / view.unit,
        yScale: annotation.height / 2 / view.unit,
        rotate: toPdfAngle(view, annotation.rotation),
        ...shape,
      });
      return;
    case "draw": {
      const points = absolutePoints(annotation).map((point) =>
        view.toPdf(rotateAround(point, centerOf(annotation), annotation.rotation)));
      for (let i = 1; i < points.length; i++) {
        page.drawLine({
          start: points[i - 1], end: points[i], color,
          thickness: annotation.strokeWidth / view.unit, lineCap: LineCapStyle.Round,
        });
      }
      return;
    }
    case "image": {
      if (!annotation.imageData) return;
      const image = await embedImage(doc, dataUrlToBytes(annotation.imageData));
      page.drawImage(image, placeBox(view, annotation, annotation.rotation));
    }
  }
}

/** Builds the saved file from the editor's page list: its pages, in its order, and no others. */
export async function saveEditedPdf(
  pages: EditedPage[],
  loadDocument: (documentId: string) => Promise<PDFDocument>,
  rasterize?: TextRasterizer,
) {
  const result = await PDFDocument.create();
  const font = await result.embedFont(StandardFonts.Helvetica);

  const needed = new Map<string, number[]>();
  for (const { source } of pages) {
    if (source.kind === "pdf") {
      needed.set(source.documentId, [...(needed.get(source.documentId) ?? []), source.index]);
    }
  }
  const copies = new Map<string, PDFPage>();
  for (const [documentId, indices] of needed) {
    const copied = await copyPagesCleanly(result, await loadDocument(documentId), indices);
    copied.forEach((page, i) => copies.set(`${documentId}:${indices[i]}`, page));
  }

  for (const { source, annotations, width, height } of pages) {
    let page: PDFPage;
    if (source.kind === "pdf") {
      page = result.addPage(copies.get(`${source.documentId}:${source.index}`)!);
    } else {
      page = result.addPage([width, height]);
      const image = await embedImage(result, dataUrlToBytes(source.imageData));
      page.drawImage(image, placeBox(getPageView(page), fitInside(image, { width, height }, 20)));
    }
    for (const annotation of annotations) {
      await drawAnnotation(result, page, font, annotation, rasterize);
    }
  }
  return result.save();
}
