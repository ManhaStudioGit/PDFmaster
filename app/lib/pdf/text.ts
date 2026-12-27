import type { PDFDocument, PDFFont, PDFPage, RGB } from "pdf-lib";
import { centerOf, placeBox, rotateAround, toPdfAngle, type Box, type PageView } from "./geometry.ts";

export const LINE_HEIGHT = 1.2;
/** Distance from the top of a line to its baseline, as a share of the font size. */
export const BASELINE = 0.93;

export type RasterText = { bytes: Uint8Array; width: number; height: number };
/** Draws text the built-in PDF fonts cannot write, such as Bangla, as a picture. */
export type TextRasterizer = (
  text: string,
  style: { size: number; color: string; bold: boolean },
) => Promise<RasterText>;

export class UnsupportedTextError extends Error {}

export function canEncode(font: PDFFont, text: string) {
  try {
    for (const line of text.split("\n")) font.encodeText(line);
    return true;
  } catch {
    return false;
  }
}

export type PreparedText = {
  width: number;
  height: number;
  draw: (page: PDFPage, view: PageView, box: Box, radians: number, opacity?: number) => void;
};

export async function prepareText(
  doc: PDFDocument,
  font: PDFFont,
  text: string,
  style: { size: number; color: string; rgb: RGB; bold: boolean },
  rasterize?: TextRasterizer,
): Promise<PreparedText> {
  const { size } = style;

  if (!canEncode(font, text)) {
    if (!rasterize) throw new UnsupportedTextError("This text needs a font that is not available.");
    const picture = await rasterize(text, style);
    const image = await doc.embedPng(picture.bytes);
    return {
      width: picture.width,
      height: picture.height,
      draw: (page, view, box, radians, opacity) =>
        page.drawImage(image, {
          ...placeBox(view, { ...box, width: picture.width, height: picture.height }, radians),
          opacity,
        }),
    };
  }

  const lines = text.split("\n");
  return {
    width: Math.max(...lines.map((line) => font.widthOfTextAtSize(line, size))),
    height: lines.length * size * LINE_HEIGHT,
    draw: (page, view, box, radians, opacity) => {
      lines.forEach((line, index) => {
        if (!line) return;
        const baseline = { x: box.x, y: box.y + (index * LINE_HEIGHT + BASELINE) * size };
        page.drawText(line, {
          ...view.toPdf(rotateAround(baseline, centerOf(box), radians)),
          size: size / view.unit,
          font,
          color: style.rgb,
          rotate: toPdfAngle(view, radians),
          opacity,
        });
      });
    },
  };
}
